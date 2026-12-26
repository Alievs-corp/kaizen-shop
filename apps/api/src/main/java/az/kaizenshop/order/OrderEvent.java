package az.kaizenshop.order;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "order_events")
public class OrderEvent extends BaseEntity {

    @Column(name = "order_id", nullable = false, updatable = false)
    private UUID orderId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private OrderStatus status;

    @Column(name = "actor_id", updatable = false)
    private UUID actorId;

    @Column(updatable = false, length = 500)
    private String note;

    @Column(name = "step", nullable = false, updatable = false)
    private int step;
}
