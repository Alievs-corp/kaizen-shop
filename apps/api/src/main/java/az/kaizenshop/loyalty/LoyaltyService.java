package az.kaizenshop.loyalty;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.loyalty.BonusLedger.Posting;
import java.math.BigDecimal;
import java.math.MathContext;
import java.util.List;
import java.util.UUID;
import java.util.function.Function;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LoyaltyService {

    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));

    private final LoyaltyRulesRepository rules;
    private final BonusAccountRepository accounts;
    private final BonusEntryRepository entries;
    private final BonusLedger ledger;
    private final ApplicationEventPublisher events;

    public LoyaltyService(
            LoyaltyRulesRepository rules,
            BonusAccountRepository accounts,
            BonusEntryRepository entries,
            BonusLedger ledger,
            ApplicationEventPublisher events) {
        this.rules = rules;
        this.accounts = accounts;
        this.entries = entries;
        this.ledger = ledger;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public LoyaltyRules rules() {
        return rules.findById(LoyaltyRules.ID).orElseGet(LoyaltyRules::new);
    }

    @Transactional(readOnly = true)
    public BonusStanding standing(UUID userId) {
        BonusAccount account = accountOf(userId);
        return BonusStanding.of(rules(), account);
    }

    @Transactional(readOnly = true)
    public PageResponse<BonusEntryResponse> history(UUID userId, Integer page, Integer size) {
        return PageResponse.of(
                entries.findByUserId(userId, PageResponse.request(page, size, NEWEST)), BonusEntryResponse::from);
    }

    @Transactional(readOnly = true)
    public BigDecimal spendable(UUID userId, BigDecimal total) {
        return rules().spendable(accountOf(userId).getBalance(), total);
    }

    @Transactional(readOnly = true)
    public BigDecimal earnable(UUID userId, BigDecimal paid) {
        BigDecimal spentTotal = userId == null ? Money.zero() : accountOf(userId).getSpentTotal();
        return rules().earned(paid, spentTotal);
    }

    @Transactional(readOnly = true)
    public boolean hasPurchased(UUID userId) {
        return entries.existsByUserIdAndKind(userId, BonusKind.PURCHASE);
    }

    @Transactional
    public void spend(UUID userId, UUID orderId, BigDecimal amount, BigDecimal total) {
        requirePositive(amount);
        BonusAccount account = ledger.lock(userId);
        BonusEntry earlier = entries.findByKey(spendKey(orderId)).orElse(null);
        if (earlier != null) {
            boolean same = earlier.getUserId().equals(userId)
                    && earlier.getAmount().negate().compareTo(amount) == 0
                    && !entries.existsByKey(returnKey(orderId));
            if (!same) {
                throw ApiException.conflict("Reference already used");
            }
            return;
        }
        if (amount.compareTo(rules().spendable(account.getBalance(), total)) > 0) {
            throw ApiException.conflict("Not enough bonuses for this order");
        }
        ledger.post(account, Posting.of(BonusKind.SPEND, amount.negate(), orderId, spendKey(orderId)));
    }

    @Transactional
    public void returnSpent(UUID orderId) {
        BonusEntry spent = entries.findByKey(spendKey(orderId)).orElse(null);
        if (spent == null) {
            return;
        }
        BonusAccount account = ledger.lock(spent.getUserId());
        if (!entries.existsByKey(returnKey(orderId))) {
            ledger.post(
                    account,
                    Posting.of(BonusKind.SPEND_RETURN, spent.getAmount().negate(), orderId, returnKey(orderId)));
        }
    }

    @Transactional
    public void purchaseCompleted(UUID userId, UUID orderId, BigDecimal paid) {
        if (paid.signum() < 0) {
            throw ApiException.badRequest("Amount must not be negative");
        }
        BonusAccount account = ledger.lock(userId);
        BonusEntry earlier = entries.findByKey(purchaseKey(orderId)).orElse(null);
        if (earlier != null) {
            if (!earlier.getUserId().equals(userId) || earlier.getPurchaseAmount().compareTo(paid) != 0) {
                throw ApiException.conflict("Reference already used");
            }
            return;
        }
        boolean first = !entries.existsByUserIdAndKind(userId, BonusKind.PURCHASE);
        BigDecimal earned = rules().earned(paid, account.getSpentTotal());
        ledger.post(
                account, new Posting(BonusKind.PURCHASE, earned, paid, orderId, purchaseKey(orderId), null, null));
        if (first) {
            events.publishEvent(new FirstPurchase(userId, orderId));
        }
    }

    @Transactional
    public void purchaseRefunded(UUID orderId, UUID refundId, BigDecimal amount) {
        requirePositive(amount);
        BonusEntry purchase = entries.findByKey(purchaseKey(orderId))
                .orElseThrow(() -> ApiException.notFound("Purchase not found"));
        BonusAccount account = ledger.lock(purchase.getUserId());
        String key = "refund:" + refundId;
        BonusEntry repeated = entries.findByKey(key).orElse(null);
        if (repeated != null) {
            boolean same = repeated.getReference().equals(orderId)
                    && repeated.getPurchaseAmount().negate().compareTo(amount) == 0;
            if (!same) {
                throw ApiException.conflict("Reference already used");
            }
            return;
        }
        List<BonusEntry> refunds = entries.findByReferenceAndKind(orderId, BonusKind.PURCHASE_REFUND);
        BigDecimal refunded = amount.subtract(total(refunds, BonusEntry::getPurchaseAmount));
        BigDecimal paid = purchase.getPurchaseAmount();
        if (refunded.compareTo(paid) > 0) {
            throw ApiException.conflict("More than the paid amount");
        }
        BigDecimal due = Money.of(purchase.getAmount()
                .multiply(refunded)
                .divide(paid, MathContext.DECIMAL64));
        BigDecimal takenBefore = total(refunds, BonusEntry::getAmount).negate();
        ledger.post(
                account,
                new Posting(
                        BonusKind.PURCHASE_REFUND,
                        takenBefore.subtract(due),
                        amount.negate(),
                        orderId,
                        key,
                        null,
                        null));
        if (refunded.compareTo(paid) == 0) {
            events.publishEvent(new PurchaseReversed(purchase.getUserId(), orderId));
        }
    }

    @Transactional
    public void rewardReferral(UUID userId, UUID referralId, BigDecimal amount) {
        String key = "referral:" + referralId + ":" + userId;
        BonusAccount account = ledger.lock(userId);
        if (amount.signum() > 0 && !entries.existsByKey(key)) {
            ledger.post(account, Posting.of(BonusKind.REFERRAL, amount, referralId, key));
        }
    }

    @Transactional
    public void takeBackReferral(UUID userId, UUID referralId) {
        BonusEntry rewarded =
                entries.findByKey("referral:" + referralId + ":" + userId).orElse(null);
        if (rewarded == null) {
            return;
        }
        String key = "referral-return:" + referralId + ":" + userId;
        BonusAccount account = ledger.lock(userId);
        if (!entries.existsByKey(key)) {
            ledger.post(
                    account,
                    Posting.of(BonusKind.REFERRAL_RETURN, rewarded.getAmount().negate(), referralId, key));
        }
    }

    @Transactional
    public void awardQuest(UUID userId, UUID submissionId, UUID awardId, BigDecimal amount) {
        requirePositive(amount);
        if (!rules().isActive()) {
            throw ApiException.conflict("The bonus programme is switched off");
        }
        BonusAccount account = ledger.lock(userId);
        ledger.post(account, Posting.of(BonusKind.QUEST, amount, submissionId, questKey(awardId)));
    }

    @Transactional
    public void takeBackQuest(UUID awardId) {
        BonusEntry awarded = entries.findByKey(questKey(awardId))
                .orElseThrow(() -> ApiException.notFound("Quest reward not found"));
        BonusAccount account = ledger.lock(awarded.getUserId());
        String key = "quest-return:" + awardId;
        if (!entries.existsByKey(key)) {
            ledger.post(
                    account,
                    Posting.of(BonusKind.QUEST_RETURN, awarded.getAmount().negate(), awarded.getReference(), key));
        }
    }

    private BonusAccount accountOf(UUID userId) {
        return accounts.findByUserId(userId).orElseGet(BonusAccount::new);
    }

    private static BigDecimal total(List<BonusEntry> found, Function<BonusEntry, BigDecimal> amount) {
        return found.stream().map(amount).reduce(Money.zero(), BigDecimal::add);
    }

    private static void requirePositive(BigDecimal amount) {
        if (amount.signum() <= 0) {
            throw ApiException.badRequest("Amount must be positive");
        }
    }

    private static String spendKey(UUID orderId) {
        return "spend:" + orderId;
    }

    private static String returnKey(UUID orderId) {
        return "spend-return:" + orderId;
    }

    private static String questKey(UUID awardId) {
        return "quest:" + awardId;
    }

    private static String purchaseKey(UUID orderId) {
        return "purchase:" + orderId;
    }
}
