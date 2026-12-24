package az.kaizenshop.catalog;

import java.math.BigDecimal;

public record ProductSearch(
        String q,
        String category,
        String franchise,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        Boolean inStock,
        Boolean isNew,
        String sort,
        Integer page,
        Integer size) {
}
