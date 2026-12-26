package az.kaizenshop.loyalty;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.loyalty.AdminLoyaltyDtos.AdjustmentRequest;
import az.kaizenshop.loyalty.AdminLoyaltyDtos.AdminBonusAccount;
import az.kaizenshop.loyalty.AdminLoyaltyDtos.AdminBonusEntry;
import az.kaizenshop.loyalty.AdminLoyaltyDtos.RankRequest;
import az.kaizenshop.loyalty.AdminLoyaltyDtos.RulesRequest;
import az.kaizenshop.loyalty.BonusLedger.Posting;
import az.kaizenshop.user.UserContact;
import az.kaizenshop.user.UserService;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminLoyaltyService {

    private static final Sort LATEST = Sort.by(Sort.Order.desc("updatedAt"));
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));
    private static final Map<String, String> COLUMNS =
            Map.of("balance", "balance", "spent", "spentTotal", "updated", "updatedAt");

    private final LoyaltyRulesRepository rules;
    private final BonusAccountRepository accounts;
    private final BonusEntryRepository entries;
    private final BonusLedger ledger;
    private final LoyaltyService loyalty;
    private final UserService users;
    private final AuditService audit;
    private final Clock clock;

    public AdminLoyaltyService(
            LoyaltyRulesRepository rules,
            BonusAccountRepository accounts,
            BonusEntryRepository entries,
            BonusLedger ledger,
            LoyaltyService loyalty,
            UserService users,
            AuditService audit,
            Clock clock) {
        this.rules = rules;
        this.accounts = accounts;
        this.entries = entries;
        this.ledger = ledger;
        this.loyalty = loyalty;
        this.users = users;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public LoyaltyProgramme rules() {
        return LoyaltyProgramme.from(loyalty.rules());
    }

    @Transactional
    public LoyaltyProgramme update(RulesRequest request) {
        Map<Rank, RankTerms> ranks = ranksOf(request.ranks());
        rules.insertIfAbsent(LoyaltyRules.ID, Instant.now(clock));
        LoyaltyRules current =
                rules.lockById(LoyaltyRules.ID).orElseThrow(() -> ApiException.conflict("Conflicting update"));
        LoyaltyProgramme before = LoyaltyProgramme.from(current);
        current.setActive(request.active());
        current.setEarnPercent(Money.of(request.earnPercent()));
        current.setMaxSpendPercent(Money.of(request.maxSpendPercent()));
        current.setMinSpendTotal(Money.of(request.minSpendTotal()));
        current.setReferrerBonus(Money.of(request.referrerBonus()));
        current.setRefereeBonus(Money.of(request.refereeBonus()));
        current.getRanks().clear();
        current.getRanks().putAll(ranks);
        rules.flush();
        LoyaltyProgramme after = LoyaltyProgramme.from(current);
        audit.record("LOYALTY_RULES_UPDATE", "LoyaltyRules", LoyaltyRules.ID, before, after);
        return after;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminBonusAccount> accounts(String query, String sort, Integer page, Integer size) {
        Specification<BonusAccount> matching = Specification.unrestricted();
        if (query != null && !query.isBlank()) {
            Set<UUID> ids = users.idsMatching(query);
            if (ids.isEmpty()) {
                return PageResponse.empty(page, size);
            }
            matching = (root, criteria, cb) -> root.get("userId").in(ids);
        }
        Page<BonusAccount> found =
                accounts.findAll(matching, PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, LATEST)));
        Map<UUID, UserContact> contacts =
                users.contactsOf(found.stream().map(BonusAccount::getUserId).toList());
        LoyaltyRules current = loyalty.rules();
        return PageResponse.of(
                found, account -> AdminBonusAccount.from(account, contacts.get(account.getUserId()), current));
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminBonusEntry> entries(UUID userId, Integer page, Integer size) {
        users.get(userId);
        Page<BonusEntry> found = entries.findByUserId(userId, PageResponse.request(page, size, NEWEST));
        Map<UUID, UserContact> actors = users.contactsOf(found.stream()
                .map(BonusEntry::getActorId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet()));
        return PageResponse.of(
                found,
                entry -> AdminBonusEntry.from(entry, entry.getActorId() == null ? null : actors.get(entry.getActorId())));
    }

    @Transactional
    public BonusStanding adjust(UUID actorId, UUID userId, AdjustmentRequest request) {
        if (request.amount().signum() == 0) {
            throw ApiException.invalid("amount", "Must not be zero");
        }
        users.get(userId);
        BonusAccount account = ledger.lock(userId);
        String key = "adjustment:" + request.requestId();
        BonusEntry earlier = entries.findByKey(key).orElse(null);
        if (earlier != null) {
            if (!earlier.getUserId().equals(userId) || earlier.getAmount().compareTo(request.amount()) != 0) {
                throw ApiException.conflict("Reference already used");
            }
            return loyalty.standing(userId);
        }
        if (request.amount().signum() < 0 && account.getBalance().add(request.amount()).signum() < 0) {
            throw ApiException.invalid("amount", "The customer has fewer bonuses");
        }
        BonusEntry entry = ledger.post(
                account,
                new Posting(
                        BonusKind.ADJUSTMENT,
                        request.amount(),
                        Money.zero(),
                        request.requestId(),
                        key,
                        request.note().strip(),
                        actorId));
        audit.record("BONUS_ADJUST", "BonusAccount", userId, null, AdminBonusEntry.from(entry, null));
        return loyalty.standing(userId);
    }

    private static Map<Rank, RankTerms> ranksOf(List<RankRequest> requested) {
        Map<Rank, RankRequest> byRank = new EnumMap<>(Rank.class);
        for (RankRequest request : requested) {
            if (byRank.put(request.rank(), request) != null) {
                throw ApiException.invalid("ranks", "The same rank is listed twice");
            }
        }
        BigDecimal previous = Money.zero();
        Map<Rank, RankTerms> ranks = new EnumMap<>(Rank.class);
        for (RankRequest request : byRank.values()) {
            BigDecimal threshold =
                    request.rank() == Rank.KOHAI ? Money.zero() : Money.nullable(request.threshold());
            if (request.rank() != Rank.KOHAI && threshold != null) {
                if (threshold.compareTo(previous) <= 0) {
                    throw ApiException.invalid("ranks", "Each rank needs a higher threshold than the one before");
                }
                previous = threshold;
            }
            ranks.put(request.rank(), new RankTerms(threshold, Money.of(request.extraPercent())));
        }
        return ranks;
    }
}
