package az.kaizenshop.mysterybox;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.util.UUID;

@Embeddable
public record PoolItem(
        @Column(name = "variant_id", nullable = false) UUID variantId,
        @Column(nullable = false) int weight) {
}
