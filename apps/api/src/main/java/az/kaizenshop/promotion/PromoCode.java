package az.kaizenshop.promotion;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.Money;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "promo_codes")
public class PromoCode extends BaseEntity {

    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(nullable = false, length = 160)
    private String note = "";

    @Column(name = "user_id")
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "discount_type", nullable = false, length = 20)
    private DiscountType discountType = DiscountType.PERCENT;

    @Column(name = "discount_value", nullable = false, precision = 12, scale = 2)
    private BigDecimal discountValue = Money.zero();

    @Column(name = "max_discount", precision = 12, scale = 2)
    private BigDecimal maxDiscount;

    @Column(name = "min_total", nullable = false, precision = 12, scale = 2)
    private BigDecimal minTotal = Money.zero();

    @Column(name = "with_campaigns", nullable = false)
    private boolean withCampaigns;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at")
    private Instant endsAt;

    @Column(name = "max_uses")
    private Integer maxUses;

    @Column(name = "max_uses_per_user")
    private Integer maxUsesPerUser;

    @Column(name = "used_count", nullable = false)
    private int usedCount;

    @Column(nullable = false)
    private boolean active;

    boolean usedUp() {
        return maxUses != null && usedCount >= maxUses;
    }

    BigDecimal discountOn(BigDecimal base) {
        BigDecimal discount = Discounts.of(discountType, discountValue, base);
        return maxDiscount == null ? discount : discount.min(Money.of(maxDiscount));
    }
}
