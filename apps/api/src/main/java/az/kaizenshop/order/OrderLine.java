package az.kaizenshop.order;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "order_lines")
public class OrderLine extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, updatable = false)
    private Order order;

    @Column(nullable = false, updatable = false)
    private int position;

    @Column(name = "variant_id", nullable = false, updatable = false)
    private UUID variantId;

    @Column(name = "product_id", nullable = false, updatable = false)
    private UUID productId;

    @Column(name = "seller_id", updatable = false)
    private UUID sellerId;

    @Column(name = "commission_percent", updatable = false, precision = 5, scale = 2)
    private BigDecimal commissionPercent;

    @Column(nullable = false, updatable = false, length = 280)
    private String slug;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "product_name_az", nullable = false, length = 255))
    @AttributeOverride(name = "ru", column = @Column(name = "product_name_ru", nullable = false, length = 255))
    @AttributeOverride(name = "en", column = @Column(name = "product_name_en", nullable = false, length = 255))
    private LocalizedText productName;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "variant_name_az", nullable = false, length = 160))
    @AttributeOverride(name = "ru", column = @Column(name = "variant_name_ru", nullable = false, length = 160))
    @AttributeOverride(name = "en", column = @Column(name = "variant_name_en", nullable = false, length = 160))
    private LocalizedText variantName;

    @Column(name = "image_url", updatable = false, length = 500)
    private String imageUrl;

    @Column(name = "unit_price", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(nullable = false, updatable = false)
    private int quantity;

    @Column(name = "line_total", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal lineTotal;

    @Column(name = "campaign_discount", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal campaignDiscount;

    @Column(name = "campaign_id", updatable = false)
    private UUID campaignId;

    @Column(name = "promo_discount", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal promoDiscount;

    public BigDecimal value() {
        return lineTotal.subtract(campaignDiscount).subtract(promoDiscount);
    }
}
