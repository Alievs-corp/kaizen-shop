package az.kaizenshop.catalog;

import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Embedded;

@Embeddable
public record ProductAttribute(
        @Embedded
        @AttributeOverride(name = "az", column = @Column(name = "name_az", nullable = false, length = 120))
        @AttributeOverride(name = "ru", column = @Column(name = "name_ru", nullable = false, length = 120))
        @AttributeOverride(name = "en", column = @Column(name = "name_en", nullable = false, length = 120))
        LocalizedText name,
        @Embedded
        @AttributeOverride(name = "az", column = @Column(name = "value_az", nullable = false, length = 255))
        @AttributeOverride(name = "ru", column = @Column(name = "value_ru", nullable = false, length = 255))
        @AttributeOverride(name = "en", column = @Column(name = "value_en", nullable = false, length = 255))
        LocalizedText value) {
}
