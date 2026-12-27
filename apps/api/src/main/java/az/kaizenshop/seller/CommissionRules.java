package az.kaizenshop.seller;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.Money;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "commission_rules")
public class CommissionRules extends BaseEntity {

    static final UUID ID = UUID.fromString("2f5d8c1e-6a47-4b0f-8e39-5c7a1d9b4e20");

    @Column(name = "default_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal defaultPercent = Money.zero();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "commission_category_rates", joinColumns = @JoinColumn(name = "rules_id"))
    @MapKeyColumn(name = "category_id")
    @Column(name = "percent", nullable = false, precision = 5, scale = 2)
    private Map<UUID, BigDecimal> categories = new HashMap<>();

    public CommissionRules() {
        setId(ID);
    }
}
