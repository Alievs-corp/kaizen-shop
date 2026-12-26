package az.kaizenshop.order;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "orders")
public class Order extends BaseEntity {

    @Column(nullable = false, unique = true, updatable = false)
    private long number;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "request_id", nullable = false, updatable = false)
    private UUID requestId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrderStatus status = OrderStatus.PENDING_PAYMENT;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private Fulfilment fulfilment;

    @Column(name = "contact_name", nullable = false, length = 120)
    private String contactName;

    @Column(name = "contact_phone", nullable = false, length = 20)
    private String contactPhone;

    @Column(name = "branch_id", updatable = false)
    private UUID branchId;

    @Column(name = "branch_name", updatable = false, length = 160)
    private String branchName;

    @Column(name = "branch_address", updatable = false, length = 360)
    private String branchAddress;

    @Column(name = "zone_id", updatable = false)
    private UUID zoneId;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "zone_name_az", length = 120))
    @AttributeOverride(name = "ru", column = @Column(name = "zone_name_ru", length = 120))
    @AttributeOverride(name = "en", column = @Column(name = "zone_name_en", length = 120))
    private LocalizedText zoneName;

    @Column(name = "delivery_city", length = 80)
    private String deliveryCity;

    @Column(name = "delivery_line", length = 250)
    private String deliveryLine;

    @Column(name = "delivery_note", length = 250)
    private String deliveryNote;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal subtotal;

    @Column(name = "campaign_discount", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal campaignDiscount;

    @Column(name = "promo_code", updatable = false, length = 40)
    private String promoCode;

    @Column(name = "promo_discount", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal promoDiscount;

    @Column(name = "bonuses_used", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal bonusesUsed;

    @Column(name = "certificate_used", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal certificateUsed;

    @Column(name = "delivery_fee", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal deliveryFee;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal total;

    @Column(name = "item_count", nullable = false, updatable = false)
    private int itemCount;

    @Column(name = "reserved_until", nullable = false)
    private Instant reservedUntil;

    @Column(name = "paid_at")
    private Instant paidAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<OrderLine> lines = new ArrayList<>();

    void add(OrderLine line) {
        line.setOrder(this);
        line.setPosition(lines.size());
        lines.add(line);
    }

    public BigDecimal goodsTotal() {
        return subtotal.subtract(campaignDiscount).subtract(promoDiscount);
    }

    public BigDecimal earningTotal() {
        return goodsTotal().subtract(bonusesUsed);
    }
}
