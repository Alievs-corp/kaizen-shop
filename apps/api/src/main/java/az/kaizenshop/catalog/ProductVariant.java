package az.kaizenshop.catalog;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "product_variants")
public class ProductVariant extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false, unique = true, length = 80)
    private String sku;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "name_az", nullable = false, length = 160))
    @AttributeOverride(name = "ru", column = @Column(name = "name_ru", nullable = false, length = 160))
    @AttributeOverride(name = "en", column = @Column(name = "name_en", nullable = false, length = 160))
    private LocalizedText name = LocalizedText.empty();

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(name = "compare_at_price", precision = 12, scale = 2)
    private BigDecimal compareAtPrice;

    @Column(nullable = false)
    private int stock;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false)
    private int position;
}
