package az.kaizenshop.promotion;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "certificate_sale_rules")
public class CertificateSaleRules extends BaseEntity {

    static final UUID ID = UUID.fromString("7c1e4a92-3d58-4f6b-9a07-b2e85d1c6f34");
    static final int DEFAULT_MONTHS = 12;

    @Column(name = "valid_months", nullable = false)
    private int validMonths = DEFAULT_MONTHS;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "certificate_sale_amounts", joinColumns = @JoinColumn(name = "rules_id"))
    @Column(name = "amount", nullable = false, precision = 12, scale = 2)
    private Set<BigDecimal> amounts = new HashSet<>();

    public CertificateSaleRules() {
        setId(ID);
    }

    List<BigDecimal> sortedAmounts() {
        return amounts.stream().sorted().toList();
    }
}
