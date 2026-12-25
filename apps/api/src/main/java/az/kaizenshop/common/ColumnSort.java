package az.kaizenshop.common;

import java.util.Map;
import org.springframework.data.domain.Sort;

public final class ColumnSort {

    private ColumnSort() {
    }

    public static Sort parse(String value, Map<String, String> columns, Sort fallback) {
        Sort tieBreaker = Sort.by("id");
        if (value != null) {
            int separator = value.lastIndexOf('_');
            String property = separator < 0 ? null : columns.get(value.substring(0, separator));
            String direction = value.substring(separator + 1);
            if (property != null && (direction.equals("asc") || direction.equals("desc"))) {
                return Sort.by(Sort.Direction.fromString(direction), property).and(tieBreaker);
            }
        }
        return fallback.and(tieBreaker);
    }
}
