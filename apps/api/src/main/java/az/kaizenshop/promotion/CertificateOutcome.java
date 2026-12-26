package az.kaizenshop.promotion;

import az.kaizenshop.common.Money;
import java.math.BigDecimal;

public record CertificateOutcome(String ending, BigDecimal balance, BigDecimal used, OfferProblem problem) {

    static CertificateOutcome refused(OfferProblem problem) {
        return new CertificateOutcome(null, Money.zero(), Money.zero(), problem);
    }
}
