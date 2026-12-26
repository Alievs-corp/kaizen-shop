package az.kaizenshop.promotion;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "campaigns")
public class Campaign extends BaseEntity {

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "name_az", nullable = false, length = 120))
    @AttributeOverride(name = "ru", column = @Column(name = "name_ru", nullable = false, length = 120))
    @AttributeOverride(name = "en", column = @Column(name = "name_en", nullable = false, length = 120))
    private LocalizedText name = LocalizedText.empty();

    @Enumerated(EnumType.STRING)
    @Column(name = "discount_type", nullable = false, length = 20)
    private DiscountType discountType = DiscountType.PERCENT;

    @Column(name = "discount_value", nullable = false, precision = 12, scale = 2)
    private BigDecimal discountValue = Money.zero();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CampaignScope scope = CampaignScope.ALL;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "campaign_targets", joinColumns = @JoinColumn(name = "campaign_id"))
    @Column(name = "target_id", nullable = false)
    private Set<UUID> targets = new HashSet<>();

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @Column(nullable = false)
    private boolean active;

    boolean covers(PricedItem item) {
        return switch (scope) {
            case ALL -> true;
            case CATEGORY -> item.categoryIds().stream().anyMatch(targets::contains);
            case FRANCHISE -> item.franchiseId() != null && targets.contains(item.franchiseId());
            case PRODUCT -> targets.contains(item.productId());
        };
    }
}
