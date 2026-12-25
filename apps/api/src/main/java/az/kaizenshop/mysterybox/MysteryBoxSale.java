package az.kaizenshop.mysterybox;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "mystery_box_sales")
public class MysteryBoxSale extends BaseEntity {

    @Column(nullable = false, updatable = false, unique = true)
    private UUID reference;

    @Column(name = "box_id", nullable = false, updatable = false)
    private UUID boxId;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MysteryBoxSaleStatus status = MysteryBoxSaleStatus.SOLD;

    @ElementCollection
    @CollectionTable(name = "mystery_box_sale_items", joinColumns = @JoinColumn(name = "sale_id"))
    private Set<SoldItem> items = new HashSet<>();
}
