package az.kaizenshop.loyalty;

import java.math.BigDecimal;

public record RankRule(Rank rank, BigDecimal threshold, BigDecimal extraPercent) {
}
