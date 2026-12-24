package az.kaizenshop.catalog;

import java.util.Locale;
import org.springframework.data.domain.Sort;

public enum ProductSort {
    NEWEST(Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"))),
    POPULAR(Sort.by(Sort.Order.desc("popularity"), Sort.Order.desc("createdAt"), Sort.Order.asc("id"))),
    PRICE_ASC(Sort.by(Sort.Order.asc("price"), Sort.Order.desc("createdAt"), Sort.Order.asc("id"))),
    PRICE_DESC(Sort.by(Sort.Order.desc("price"), Sort.Order.desc("createdAt"), Sort.Order.asc("id")));

    private final Sort sort;

    ProductSort(Sort sort) {
        this.sort = sort;
    }

    public Sort sort() {
        return sort;
    }

    public static ProductSort parse(String value) {
        if (value == null || value.isBlank()) {
            return NEWEST;
        }
        try {
            return valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            return NEWEST;
        }
    }
}
