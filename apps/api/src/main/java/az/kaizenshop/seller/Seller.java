package az.kaizenshop.seller;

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
import org.hibernate.annotations.Formula;

@Getter
@Setter
@Entity
@Table(name = "seller")
public class Seller extends BaseEntity {

    @Column(name = "owner_id", unique = true, updatable = false)
    private UUID ownerId;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(nullable = false, unique = true, updatable = false, length = 180)
    private String slug;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SellerStatus status = SellerStatus.ACTIVE;

    @Column(name = "commission_percent", precision = 5, scale = 2)
    private BigDecimal commissionPercent;

    @Formula("(select count(*) from products p where p.seller_id = id)")
    private long productCount;

    public boolean isActive() {
        return status == SellerStatus.ACTIVE;
    }

    public void setActive(boolean active) {
        if (active != isActive()) {
            status = active ? SellerStatus.ACTIVE : SellerStatus.INACTIVE;
        }
    }
}
