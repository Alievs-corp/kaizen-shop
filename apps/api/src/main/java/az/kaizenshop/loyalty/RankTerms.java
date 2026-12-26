package az.kaizenshop.loyalty;

import az.kaizenshop.common.Money;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.math.BigDecimal;

@Embeddable
public record RankTerms(
        @Column(precision = 12, scale = 2) BigDecimal threshold,
        @Column(name = "extra_percent", nullable = false, precision = 5, scale = 2) BigDecimal extraPercent) {

    static RankTerms unset(Rank rank) {
        return new RankTerms(rank == Rank.KOHAI ? Money.zero() : null, Money.zero());
    }
}
