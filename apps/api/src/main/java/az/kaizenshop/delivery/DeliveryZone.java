package az.kaizenshop.delivery;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "delivery_zones")
public class DeliveryZone extends BaseEntity {

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "name_az", nullable = false, length = 120))
    @AttributeOverride(name = "ru", column = @Column(name = "name_ru", nullable = false, length = 120))
    @AttributeOverride(name = "en", column = @Column(name = "name_en", nullable = false, length = 120))
    private LocalizedText name = LocalizedText.empty();

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal fee;

    @Column(name = "free_from", precision = 12, scale = 2)
    private BigDecimal freeFrom;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean active = true;

    BigDecimal feeFor(BigDecimal goodsTotal) {
        return freeFrom != null && goodsTotal.compareTo(freeFrom) >= 0 ? Money.zero() : Money.of(fee);
    }
}
