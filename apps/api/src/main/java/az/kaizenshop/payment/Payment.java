package az.kaizenshop.payment;

import az.kaizenshop.common.BaseEntity;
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
@Table(name = "payments")
public class Payment extends BaseEntity {

    @Column(name = "order_id", updatable = false)
    private UUID orderId;

    @Column(name = "purchase_id", updatable = false)
    private UUID purchaseId;

    @Column(name = "request_id", nullable = false, unique = true, updatable = false)
    private UUID requestId = UUID.randomUUID();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PaymentStatus status = PaymentStatus.STARTING;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(unique = true, length = 100)
    private String reference;

    @Column(length = 1000)
    private String url;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "next_check_at", nullable = false)
    private Instant nextCheckAt;
}
