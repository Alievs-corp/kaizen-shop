package az.kaizenshop.loyalty;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.Money;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.MapKeyEnumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "loyalty_rules")
public class LoyaltyRules extends BaseEntity {

    static final UUID ID = UUID.fromString("7c0f6a52-3b1e-4d8f-9a64-0f1d2b3c4e5f");

    @Column(nullable = false)
    private boolean active;

    @Column(name = "earn_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal earnPercent = Money.zero();

    @Column(name = "max_spend_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal maxSpendPercent = Money.zero();

    @Column(name = "min_spend_total", nullable = false, precision = 12, scale = 2)
    private BigDecimal minSpendTotal = Money.zero();

    @Column(name = "referrer_bonus", nullable = false, precision = 12, scale = 2)
    private BigDecimal referrerBonus = Money.zero();

    @Column(name = "referee_bonus", nullable = false, precision = 12, scale = 2)
    private BigDecimal refereeBonus = Money.zero();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "loyalty_rank_rules", joinColumns = @JoinColumn(name = "rules_id"))
    @MapKeyColumn(name = "rank_code", length = 20)
    @MapKeyEnumerated(EnumType.STRING)
    private Map<Rank, RankTerms> ranks = new EnumMap<>(Rank.class);

    public LoyaltyRules() {
        setId(ID);
    }

    public List<RankRule> ladder() {
        return Arrays.stream(Rank.values())
                .map(rank -> {
                    RankTerms terms = ranks.getOrDefault(rank, RankTerms.unset(rank));
                    return new RankRule(rank, terms.threshold(), terms.extraPercent());
                })
                .toList();
    }

    public RankRule rankFor(BigDecimal spentTotal) {
        List<RankRule> ladder = ladder();
        return ladder.stream()
                .filter(rule -> rule.threshold() != null && rule.threshold().compareTo(spentTotal) <= 0)
                .reduce((lower, higher) -> higher)
                .orElse(ladder.getFirst());
    }

    public Optional<RankRule> rankAfter(BigDecimal spentTotal) {
        return ladder().stream()
                .filter(rule -> rule.threshold() != null && rule.threshold().compareTo(spentTotal) > 0)
                .findFirst();
    }

    public BigDecimal earned(BigDecimal paid, BigDecimal spentTotal) {
        return active ? Money.percent(paid, earnPercent.add(rankFor(spentTotal).extraPercent())) : Money.zero();
    }

    public BigDecimal spendable(BigDecimal balance, BigDecimal total) {
        if (!active || total.compareTo(minSpendTotal) < 0) {
            return Money.zero();
        }
        return Money.percentDown(total, maxSpendPercent).min(balance).max(Money.zero());
    }
}
