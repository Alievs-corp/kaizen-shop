package az.kaizenshop.catalog;

import java.util.Collection;
import java.util.Map;
import java.util.UUID;

public interface ProductSellers {

    record ProductSeller(UUID id, String name) {
    }

    boolean exists(UUID id);

    ProductSeller ref(UUID id);

    Map<UUID, ProductSeller> refs(Collection<UUID> ids);
}
