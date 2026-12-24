package az.kaizenshop.catalog;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

public record IdCount(UUID id, long total) {

    public static Map<UUID, Long> toMap(List<IdCount> rows) {
        return rows.stream().collect(Collectors.toMap(IdCount::id, IdCount::total));
    }
}
