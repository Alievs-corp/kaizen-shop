package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PromoCodeService {

    private final PromoCodeRepository codes;
    private final PromoRedemptionRepository redemptions;
    private final EntityManager entityManager;
    private final Clock clock;

    public PromoCodeService(
            PromoCodeRepository codes,
            PromoRedemptionRepository redemptions,
            EntityManager entityManager,
            Clock clock) {
        this.codes = codes;
        this.redemptions = redemptions;
        this.entityManager = entityManager;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PromoOutcome check(String raw, UUID userId, PromoBasis basis) {
        String code = OfferCodes.normalize(raw);
        return codes.findByCode(code)
                .map(found -> outcome(found, userId, basis))
                .orElseGet(() -> PromoOutcome.refused(code, OfferProblem.UNKNOWN));
    }

    @Transactional(readOnly = true)
    public List<PersonalOffer> offers(UUID userId) {
        return codes.findOffers(userId, Instant.now(clock)).stream()
                .filter(code -> !usedByUser(code, userId))
                .map(PersonalOffer::from)
                .toList();
    }

    @Transactional
    public void redeem(UUID userId, UUID orderId, String raw, PromoBasis basis, BigDecimal discount) {
        PromoCode code = codes.lockByCode(OfferCodes.normalize(raw))
                .orElseThrow(() -> ApiException.conflict("Promo code is no longer valid"));
        entityManager.refresh(code);
        PromoRedemption earlier = redemptions.findByOrderId(orderId).orElse(null);
        if (earlier != null) {
            boolean same = earlier.getCodeId().equals(code.getId())
                    && earlier.getUserId().equals(userId)
                    && earlier.getDiscount().compareTo(discount) == 0
                    && earlier.getReleasedAt() == null;
            if (!same) {
                throw ApiException.conflict("Reference already used");
            }
            return;
        }
        PromoOutcome outcome = outcome(code, userId, basis);
        if (!outcome.applied() || outcome.discount().compareTo(discount) != 0) {
            throw ApiException.conflict("Promo code is no longer valid");
        }
        code.setUsedCount(code.getUsedCount() + 1);
        PromoRedemption redemption = new PromoRedemption();
        redemption.setCodeId(code.getId());
        redemption.setUserId(userId);
        redemption.setOrderId(orderId);
        redemption.setDiscount(Money.of(discount));
        redemptions.saveAndFlush(redemption);
    }

    @Transactional
    public void release(UUID orderId) {
        PromoRedemption redemption = redemptions.findByOrderId(orderId).orElse(null);
        if (redemption == null) {
            return;
        }
        PromoCode code = codes.lockById(redemption.getCodeId()).orElseThrow();
        entityManager.refresh(code);
        entityManager.refresh(redemption);
        if (redemption.getReleasedAt() == null) {
            redemption.setReleasedAt(Instant.now(clock));
            code.setUsedCount(code.getUsedCount() - 1);
            codes.flush();
        }
    }

    private PromoOutcome outcome(PromoCode code, UUID userId, PromoBasis basis) {
        OfferProblem problem = problem(code, userId, basis);
        if (problem != null) {
            return PromoOutcome.refused(code.getCode(), problem);
        }
        BigDecimal discount = code.discountOn(code.isWithCampaigns() ? basis.total() : basis.regularTotal());
        return discount.signum() > 0
                ? new PromoOutcome(code.getCode(), discount, null, code.isWithCampaigns())
                : PromoOutcome.refused(code.getCode(), OfferProblem.NOTHING_TO_DISCOUNT);
    }

    private OfferProblem problem(PromoCode code, UUID userId, PromoBasis basis) {
        Instant now = Instant.now(clock);
        if (!code.isActive() || (code.getUserId() != null && !code.getUserId().equals(userId))) {
            return OfferProblem.UNKNOWN;
        }
        if (now.isBefore(code.getStartsAt())) {
            return OfferProblem.NOT_STARTED;
        }
        if (code.getEndsAt() != null && !now.isBefore(code.getEndsAt())) {
            return OfferProblem.EXPIRED;
        }
        if (userId != null && usedByUser(code, userId)) {
            return OfferProblem.ALREADY_USED;
        }
        if (code.usedUp()) {
            return OfferProblem.USED_UP;
        }
        return basis.total().compareTo(code.getMinTotal()) < 0 ? OfferProblem.BELOW_MINIMUM : null;
    }

    private boolean usedByUser(PromoCode code, UUID userId) {
        return code.getMaxUsesPerUser() != null
                && redemptions.countByCodeIdAndUserIdAndReleasedAtIsNull(code.getId(), userId)
                        >= code.getMaxUsesPerUser();
    }
}
