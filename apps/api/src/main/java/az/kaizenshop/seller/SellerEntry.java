package az.kaizenshop.seller;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.Money;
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
@Table(name = "seller_entries")
public class SellerEntry extends BaseEntity {

    @Column(name = "seller_id", nullable = false, updatable = false)
    private UUID sellerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private SellerEntryKind kind;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal goods = Money.zero();

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal commission = Money.zero();

    @Column(name = "order_number", updatable = false)
    private Long orderNumber;

    @Column(nullable = false, updatable = false)
    private UUID reference;

    @Column(name = "entry_key", nullable = false, updatable = false, unique = true, length = 120)
    private String key;

    @Column(updatable = false, length = 300)
    private String note;

    @Column(name = "actor_id", updatable = false)
    private UUID actorId;
}
