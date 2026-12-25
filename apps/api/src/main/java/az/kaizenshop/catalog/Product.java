package az.kaizenshop.catalog;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.DynamicUpdate;

@Getter
@Setter
@Entity
@DynamicUpdate
@Table(name = "products")
public class Product extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "franchise_id")
    private Franchise franchise;

    @Column(name = "seller_id")
    private UUID sellerId;

    @Column(nullable = false, unique = true, length = 280)
    private String slug;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "name_az", nullable = false, length = 255))
    @AttributeOverride(name = "ru", column = @Column(name = "name_ru", nullable = false, length = 255))
    @AttributeOverride(name = "en", column = @Column(name = "name_en", nullable = false, length = 255))
    private LocalizedText name = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "description_az", nullable = false, length = 4000))
    @AttributeOverride(name = "ru", column = @Column(name = "description_ru", nullable = false, length = 4000))
    @AttributeOverride(name = "en", column = @Column(name = "description_en", nullable = false, length = 4000))
    private LocalizedText description = LocalizedText.empty();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductStatus status = ProductStatus.DRAFT;

    @Column(name = "is_new", nullable = false)
    private boolean newArrival;

    @Column(nullable = false)
    private int popularity;

    @Column(nullable = false, precision = 3, scale = 2)
    private BigDecimal rating = Money.zero();

    @Column(name = "rating_count", nullable = false)
    private int ratingCount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price = Money.zero();

    @ElementCollection
    @CollectionTable(name = "product_images", joinColumns = @JoinColumn(name = "product_id"))
    @OrderColumn(name = "position")
    @Column(name = "url", nullable = false, length = 500)
    private List<String> images = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "product_attributes", joinColumns = @JoinColumn(name = "product_id"))
    @OrderColumn(name = "position")
    private List<ProductAttribute> attributes = new ArrayList<>();

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC, sku ASC")
    private List<ProductVariant> variants = new ArrayList<>();

    public void addVariant(ProductVariant variant) {
        variant.setProduct(this);
        variant.setPosition(variants.size());
        variants.add(variant);
        refreshPrice();
    }

    public void refreshPrice() {
        price = defaultVariant().map(ProductVariant::getPrice).map(Money::of).orElse(Money.zero());
    }

    public List<ProductVariant> activeVariants() {
        return variants.stream().filter(ProductVariant::isActive).toList();
    }

    public Optional<ProductVariant> defaultVariant() {
        Comparator<ProductVariant> order = Comparator.comparing(ProductVariant::getPrice)
                .thenComparing(variant -> variant.getStock() <= 0)
                .thenComparingInt(ProductVariant::getPosition);
        return variants.stream().filter(ProductVariant::isActive).min(order);
    }

    public int totalStock() {
        return activeVariants().stream().mapToInt(ProductVariant::getStock).sum();
    }

    public String primaryImage() {
        return images.isEmpty() ? null : images.getFirst();
    }
}
