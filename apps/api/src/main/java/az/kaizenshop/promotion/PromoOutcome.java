package az.kaizenshop.promotion;

import az.kaizenshop.common.Money;
import java.math.BigDecimal;

public record PromoOutcome(String code, BigDecimal discount, OfferProblem problem, boolean withCampaigns) {

    static PromoOutcome refused(String code, OfferProblem problem) {
        return new PromoOutcome(code, Money.zero(), problem, false);
    }

    public boolean applied() {
        return problem == null;
    }
}
