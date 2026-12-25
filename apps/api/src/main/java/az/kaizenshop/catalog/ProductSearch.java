package az.kaizenshop.catalog;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record ProductSearch(
        String q,
        String category,
        String franchise,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        Boolean inStock,
        Boolean isNew,
        List<UUID> ids,
        String sort,
        Integer page,
        Integer size) {
}
