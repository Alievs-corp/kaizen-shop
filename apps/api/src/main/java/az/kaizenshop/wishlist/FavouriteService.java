package az.kaizenshop.wishlist;

import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.catalog.IdCount;
import az.kaizenshop.common.ApiException;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FavouriteService {

    public static final int MAX_FAVOURITES = 100;

    private final FavouriteRepository favourites;
    private final CatalogService catalog;
    private final Clock clock;

    public FavouriteService(FavouriteRepository favourites, CatalogService catalog, Clock clock) {
        this.favourites = favourites;
        this.catalog = catalog;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<UUID> list(UUID userId) {
        return favourites.findProductIds(userId);
    }

    @Transactional(readOnly = true)
    public Map<UUID, Long> countByProduct() {
        return IdCount.toMap(favourites.countByProduct());
    }

    @Transactional
    public List<UUID> add(UUID userId, UUID productId) {
        List<UUID> current = favourites.findProductIds(userId);
        if (current.contains(productId)) {
            return current;
        }
        if (catalog.activeProductIds(Set.of(productId)).isEmpty()) {
            throw ApiException.notFound("Product not found");
        }
        if (current.size() >= MAX_FAVOURITES) {
            throw ApiException.conflict("Favourites are full");
        }
        favourites.insertIfAbsent(UUID.randomUUID(), userId, productId, clock.instant());
        return favourites.findProductIds(userId);
    }

    @Transactional
    public List<UUID> remove(UUID userId, UUID productId) {
        favourites.remove(userId, productId);
        return favourites.findProductIds(userId);
    }

    @Transactional
    public List<UUID> merge(UUID userId, List<UUID> productIds) {
        List<UUID> current = favourites.findProductIds(userId);
        Set<UUID> known = catalog.activeProductIds(productIds);
        List<UUID> added = productIds.stream()
                .distinct()
                .filter(known::contains)
                .filter(id -> !current.contains(id))
                .limit(Math.max(0, MAX_FAVOURITES - current.size()))
                .toList();
        Instant now = clock.instant();
        for (int i = 0; i < added.size(); i++) {
            favourites.insertIfAbsent(UUID.randomUUID(), userId, added.get(i), now.minusMillis(i));
        }
        return favourites.findProductIds(userId);
    }
}
