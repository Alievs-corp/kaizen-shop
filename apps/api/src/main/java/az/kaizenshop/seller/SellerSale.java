package az.kaizenshop.seller;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.Money;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "seller_sales")
public class SellerSale extends BaseEntity {

    @Column(name = "seller_id", nullable = false, updatable = false)
    private UUID sellerId;

    @Column(name = "order_id", nullable = false, updatable = false)
    private UUID orderId;

    @Column(name = "order_line_id", nullable = false, updatable = false, unique = true)
    private UUID orderLineId;

    @Column(name = "order_number", nullable = false, updatable = false)
    private long orderNumber;

    @Column(name = "product_id", nullable = false, updatable = false)
    private UUID productId;

    @Column(name = "product_name", nullable = false, updatable = false, length = 280)
    private String productName;

    @Column(nullable = false, updatable = false)
    private int quantity;

    @Column(nullable = false, updatable = false, precision = 5, scale = 2)
    private BigDecimal percent;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal goods;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal commission;

    @Column(name = "returned_goods", nullable = false, precision = 12, scale = 2)
    private BigDecimal returnedGoods = Money.zero();

    @Column(name = "returned_commission", nullable = false, precision = 12, scale = 2)
    private BigDecimal returnedCommission = Money.zero();

    @Column(name = "sold_at", nullable = false, updatable = false)
    private Instant soldAt;

    @Column(name = "available_at")
    private Instant availableAt;

    BigDecimal takeBack(BigDecimal value) {
        BigDecimal returned = returnedGoods.add(value);
        BigDecimal due = Money.part(commission, returned, goods);
        BigDecimal commissionBack = due.subtract(returnedCommission);
        returnedGoods = returned;
        returnedCommission = due;
        return commissionBack;
    }
}
