package az.kaizenshop.notification;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "notifications")
public class Notification extends BaseEntity {

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private NotificationKind kind;

    @Column(name = "product_id")
    private UUID productId;

    @Column(name = "broadcast_id")
    private UUID broadcastId;

    @Column(name = "order_id")
    private UUID orderId;

    @Column(name = "order_number")
    private Long orderNumber;

    @Column(name = "order_status", length = 20)
    private String orderStatus;

    @Column(name = "read_at")
    private Instant readAt;
}
