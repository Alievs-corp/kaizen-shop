package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.RateLimiter;
import az.kaizenshop.loyalty.FirstPurchase;
import az.kaizenshop.loyalty.LoyaltyRules;
import az.kaizenshop.loyalty.LoyaltyService;
import az.kaizenshop.loyalty.PurchaseReversed;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReferralService {

    private static final int CODE_LENGTH = 8;
    private static final int CODE_ATTEMPTS = 5;
    private static final int MAX_ATTEMPTS = 10;
    private static final Duration ATTEMPT_WINDOW = Duration.ofMinutes(10);

    private final ReferralCodeRepository codes;
    private final ReferralRepository referrals;
    private final LoyaltyService loyalty;
    private final RateLimiter rateLimiter;
    private final Clock clock;

    public ReferralService(
            ReferralCodeRepository codes,
            ReferralRepository referrals,
            LoyaltyService loyalty,
            RateLimiter rateLimiter,
            Clock clock) {
        this.codes = codes;
        this.referrals = referrals;
        this.loyalty = loyalty;
        this.rateLimiter = rateLimiter;
        this.clock = clock;
    }

    @Transactional
    public ReferralStatus status(UUID userId) {
        LoyaltyRules rules = loyalty.rules();
        return new ReferralStatus(
                codeOf(userId),
                referrals.countByReferrerId(userId),
                referrals.countByReferrerIdAndRewardedAtIsNotNullAndReversedAtIsNull(userId),
                referrals.findByRefereeId(userId).isPresent(),
                rules.isActive() ? Money.of(rules.getReferrerBonus()) : Money.zero(),
                rules.isActive() ? Money.of(rules.getRefereeBonus()) : Money.zero());
    }

    @Transactional
    public ReferralStatus accept(UUID userId, String raw) {
        rateLimiter.check("referral:" + userId, MAX_ATTEMPTS, ATTEMPT_WINDOW);
        UUID referrerId = codes.findByCode(OfferCodes.normalize(raw))
                .map(ReferralCode::getUserId)
                .orElseThrow(() -> ApiException.invalid("code", "Unknown referral code"));
        if (referrerId.equals(userId)) {
            throw ApiException.invalid("code", "This is your own code");
        }
        if (loyalty.hasPurchased(userId)) {
            throw ApiException.conflict("A referral code works only before the first purchase");
        }
        boolean mutual = referrals.findByRefereeId(referrerId)
                .filter(referral -> referral.getReferrerId().equals(userId))
                .isPresent();
        if (mutual) {
            throw ApiException.conflict("You invited this customer");
        }
        String pair = Referral.pairOf(referrerId, userId);
        if (referrals.insertIfAbsent(UUID.randomUUID(), referrerId, userId, pair, Instant.now(clock)) == 0) {
            throw ApiException.conflict("A referral code was already used");
        }
        return status(userId);
    }

    @EventListener
    @Transactional
    public void onFirstPurchase(FirstPurchase purchase) {
        LoyaltyRules rules = loyalty.rules();
        Referral referral = referrals.findByRefereeId(purchase.userId()).orElse(null);
        if (referral == null || referral.getRewardedAt() != null || !rules.isActive()) {
            return;
        }
        referral.setRewardedAt(Instant.now(clock));
        referral.setRewardedOrderId(purchase.orderId());
        referrals.saveAndFlush(referral);
        loyalty.rewardReferral(referral.getRefereeId(), referral.getId(), Money.of(rules.getRefereeBonus()));
        loyalty.rewardReferral(referral.getReferrerId(), referral.getId(), Money.of(rules.getReferrerBonus()));
    }

    @EventListener
    @Transactional
    public void onPurchaseReversed(PurchaseReversed purchase) {
        referrals.findByRefereeId(purchase.userId())
                .filter(referral -> purchase.orderId().equals(referral.getRewardedOrderId()))
                .filter(referral -> referral.getReversedAt() == null)
                .ifPresent(referral -> {
                    referral.setReversedAt(Instant.now(clock));
                    referrals.saveAndFlush(referral);
                    loyalty.takeBackReferral(referral.getRefereeId(), referral.getId());
                    loyalty.takeBackReferral(referral.getReferrerId(), referral.getId());
                });
    }

    private String codeOf(UUID userId) {
        for (int attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
            Optional<ReferralCode> found = codes.findByUserId(userId);
            if (found.isPresent()) {
                return found.get().getCode();
            }
            codes.insertIfAbsent(UUID.randomUUID(), userId, OfferCodes.random(CODE_LENGTH), Instant.now(clock));
        }
        throw ApiException.unavailable("Could not create a referral code");
    }
}
