package az.kaizenshop.loyalty;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.Immutable;

@Getter
@Setter
@Entity
@Immutable
@Table(name = "bonus_entries")
public class BonusEntry extends BaseEntity {

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private BonusKind kind;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "balance_after", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal balanceAfter;

    @Column(name = "purchase_amount", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal purchaseAmount;

    @Column(nullable = false, updatable = false)
    private UUID reference;

    @Column(name = "entry_key", nullable = false, updatable = false, unique = true, length = 120)
    private String key;

    @Column(updatable = false, length = 300)
    private String note;

    @Column(name = "actor_id", updatable = false)
    private UUID actorId;
}
