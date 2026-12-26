package az.kaizenshop.promotion;

import az.kaizenshop.common.Money;
import java.math.BigDecimal;

public record PromoOutcome(String code, BigDecimal discount, OfferProblem problem) {

    static PromoOutcome refused(String code, OfferProblem problem) {
        return new PromoOutcome(code, Money.zero(), problem);
    }

    public boolean applied() {
        return problem == null;
    }
}
