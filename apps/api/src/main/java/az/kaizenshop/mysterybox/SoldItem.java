package az.kaizenshop.mysterybox;

import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Embedded;
import java.util.UUID;

@Embeddable
public record SoldItem(
        @Column(name = "variant_id", nullable = false) UUID variantId,
        @Column(name = "product_id", nullable = false) UUID productId,
        @Embedded
        @AttributeOverride(name = "az", column = @Column(name = "product_name_az", nullable = false, length = 255))
        @AttributeOverride(name = "ru", column = @Column(name = "product_name_ru", nullable = false, length = 255))
        @AttributeOverride(name = "en", column = @Column(name = "product_name_en", nullable = false, length = 255))
        LocalizedText productName,
        @Embedded
        @AttributeOverride(name = "az", column = @Column(name = "variant_name_az", nullable = false, length = 160))
        @AttributeOverride(name = "ru", column = @Column(name = "variant_name_ru", nullable = false, length = 160))
        @AttributeOverride(name = "en", column = @Column(name = "variant_name_en", nullable = false, length = 160))
        LocalizedText variantName,
        @Column(name = "image_url", length = 500) String imageUrl) {
}
