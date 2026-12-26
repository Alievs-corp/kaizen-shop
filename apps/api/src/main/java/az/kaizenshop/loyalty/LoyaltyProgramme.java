package az.kaizenshop.loyalty;

import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.util.List;

public record LoyaltyProgramme(
        boolean active,
        BigDecimal earnPercent,
        BigDecimal maxSpendPercent,
        BigDecimal minSpendTotal,
        BigDecimal referrerBonus,
        BigDecimal refereeBonus,
        List<RankStep> ranks) {

    public record RankStep(Rank rank, BigDecimal threshold, BigDecimal extraPercent) {

        static RankStep from(RankRule rule) {
            return new RankStep(rule.rank(), Money.nullable(rule.threshold()), Money.of(rule.extraPercent()));
        }
    }

    static LoyaltyProgramme from(LoyaltyRules rules) {
        return new LoyaltyProgramme(
                rules.isActive(),
                Money.of(rules.getEarnPercent()),
                Money.of(rules.getMaxSpendPercent()),
                Money.of(rules.getMinSpendTotal()),
                Money.of(rules.getReferrerBonus()),
                Money.of(rules.getRefereeBonus()),
                rules.ladder().stream().map(RankStep::from).toList());
    }
}
