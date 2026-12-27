package az.kaizenshop.payment;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.Money;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "payment_refunds")
public class PaymentRefund extends BaseEntity {

    @Column(name = "order_id", updatable = false)
    private UUID orderId;

    @Column(name = "purchase_id", updatable = false)
    private UUID purchaseId;

    @Column(name = "payment_id", updatable = false)
    private UUID paymentId;

    @Column(name = "request_id", nullable = false, updatable = false)
    private UUID requestId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private RefundKind kind;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RefundStatus status = RefundStatus.PENDING;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal goods = Money.zero();

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal delivery = Money.zero();

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal money = Money.zero();

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal bonuses = Money.zero();

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal certificate = Money.zero();

    @Column(updatable = false, length = 500)
    private String reason;

    @Column(name = "actor_id", updatable = false)
    private UUID actorId;

    @Column(length = 500)
    private String problem;

    @Column(name = "next_check_at", nullable = false)
    private Instant nextCheckAt;

    @ElementCollection
    @CollectionTable(name = "payment_refund_items", joinColumns = @JoinColumn(name = "refund_id"))
    @MapKeyColumn(name = "order_line_id")
    @Column(name = "amount", nullable = false, precision = 12, scale = 2)
    private Map<UUID, BigDecimal> items = new HashMap<>();
}
