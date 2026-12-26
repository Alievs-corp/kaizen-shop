package az.kaizenshop.loyalty;

import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.util.Optional;

public record BonusStanding(
        boolean active,
        BigDecimal balance,
        BigDecimal spentTotal,
        Rank rank,
        BigDecimal earnPercent,
        Rank nextRank,
        BigDecimal toNextRank) {

    static BonusStanding of(LoyaltyRules rules, BonusAccount account) {
        BigDecimal spent = Money.of(account.getSpentTotal());
        RankRule current = rules.rankFor(spent);
        Optional<RankRule> next = rules.rankAfter(spent);
        return new BonusStanding(
                rules.isActive(),
                Money.of(account.getBalance()),
                spent,
                current.rank(),
                Money.of(rules.getEarnPercent().add(current.extraPercent())),
                next.map(RankRule::rank).orElse(null),
                next.map(rule -> Money.of(rule.threshold().subtract(spent))).orElse(null));
    }
}
