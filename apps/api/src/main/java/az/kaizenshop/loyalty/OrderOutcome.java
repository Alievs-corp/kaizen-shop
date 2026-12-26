package az.kaizenshop.loyalty;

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
@Table(name = "order_outcomes")
public class OrderOutcome extends BaseEntity {

    public enum Kind {
        COMPLETED,
        RELEASED
    }

    @Column(name = "order_id", nullable = false, unique = true, updatable = false)
    private UUID orderId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private Kind kind;
}
