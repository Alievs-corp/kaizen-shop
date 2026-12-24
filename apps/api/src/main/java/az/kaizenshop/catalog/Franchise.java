package az.kaizenshop.catalog;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "franchises")
public class Franchise extends BaseEntity {

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "name_az", nullable = false, length = 160))
    @AttributeOverride(name = "ru", column = @Column(name = "name_ru", nullable = false, length = 160))
    @AttributeOverride(name = "en", column = @Column(name = "name_en", nullable = false, length = 160))
    private LocalizedText name = LocalizedText.empty();

    @Column(nullable = false, length = 20)
    private String accent = Accents.DEFAULT;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean active = true;
}
