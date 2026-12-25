package az.kaizenshop.catalog;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.UUID;

public record ProductFilter(
        String query,
        Collection<UUID> categoryIds,
        UUID franchiseId,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        Boolean inStock,
        Boolean isNew,
        Collection<UUID> ids,
        ProductStatus status) {
}
