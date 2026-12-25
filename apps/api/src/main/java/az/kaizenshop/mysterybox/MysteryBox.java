package az.kaizenshop.mysterybox;

import az.kaizenshop.catalog.Accents;
import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "mystery_boxes")
public class MysteryBox extends BaseEntity {

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "name_az", nullable = false, length = 160))
    @AttributeOverride(name = "ru", column = @Column(name = "name_ru", nullable = false, length = 160))
    @AttributeOverride(name = "en", column = @Column(name = "name_en", nullable = false, length = 160))
    private LocalizedText name = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "description_az", nullable = false, length = 2000))
    @AttributeOverride(name = "ru", column = @Column(name = "description_ru", nullable = false, length = 2000))
    @AttributeOverride(name = "en", column = @Column(name = "description_en", nullable = false, length = 2000))
    private LocalizedText description = LocalizedText.empty();

    @Column(name = "franchise_id")
    private UUID franchiseId;

    @Column(nullable = false, length = 20)
    private String accent = Accents.DEFAULT;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(name = "approximate_value", nullable = false, precision = 12, scale = 2)
    private BigDecimal approximateValue;

    @Column(name = "item_count", nullable = false)
    private int itemCount;

    @Column(name = "series_limit")
    private Integer seriesLimit;

    @Column(name = "sold_count", nullable = false)
    private int soldCount;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean active;

    @ElementCollection
    @CollectionTable(name = "mystery_box_pool", joinColumns = @JoinColumn(name = "box_id"))
    private Set<PoolItem> pool = new HashSet<>();

    public Integer remaining() {
        return seriesLimit == null ? null : Math.max(0, seriesLimit - soldCount);
    }

    public boolean seriesSoldOut() {
        return seriesLimit != null && soldCount >= seriesLimit;
    }

    public Set<UUID> variantIds() {
        return pool.stream().map(PoolItem::variantId).collect(Collectors.toSet());
    }
}
