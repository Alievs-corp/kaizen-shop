package az.kaizenshop.promotion;

import az.kaizenshop.common.BaseEntity;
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
@Table(name = "promo_redemptions")
public class PromoRedemption extends BaseEntity {

    @Column(name = "code_id", nullable = false, updatable = false)
    private UUID codeId;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "order_id", nullable = false, updatable = false, unique = true)
    private UUID orderId;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal discount;

    @Column(name = "released_at")
    private Instant releasedAt;
}
