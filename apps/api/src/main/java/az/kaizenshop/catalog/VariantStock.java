package az.kaizenshop.catalog;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.EntityManager;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(propagation = Propagation.MANDATORY)
public class VariantStock {

    private final ProductVariantRepository variants;
    private final EntityManager entityManager;
    private final ApplicationEventPublisher events;

    public VariantStock(
            ProductVariantRepository variants, EntityManager entityManager, ApplicationEventPublisher events) {
        this.variants = variants;
        this.entityManager = entityManager;
        this.events = events;
    }

    public record StockedVariant(
            UUID variantId,
            UUID productId,
            UUID sellerId,
            List<UUID> categoryPath,
            LocalizedText productName,
            LocalizedText variantName,
            String imageUrl) {

        static StockedVariant from(ProductVariant variant) {
            Product product = variant.getProduct();
            return new StockedVariant(
                    variant.getId(),
                    product.getId(),
                    product.getSellerId(),
                    Stream.iterate(product.getCategory(), Objects::nonNull, Category::getParent)
                            .map(Category::getId)
                            .toList(),
                    product.getName(),
                    variant.getName(),
                    product.primaryImage());
        }
    }

    public List<StockedVariant> lockInStock(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        return lock(ids).stream()
                .filter(variant -> variant.isActive()
                        && variant.getStock() > 0
                        && variant.getProduct().getStatus() == ProductStatus.ACTIVE)
                .map(StockedVariant::from)
                .toList();
    }

    public void takeOneOfEach(Collection<UUID> ids) {
        List<ProductVariant> locked = lock(ids);
        if (locked.size() != Set.copyOf(ids).size() || locked.stream().anyMatch(variant -> variant.getStock() < 1)) {
            throw ApiException.conflict("Not enough stock");
        }
        locked.forEach(variant -> variant.setStock(variant.getStock() - 1));
    }

    public void putBackOneOfEach(Collection<UUID> ids) {
        if (!ids.isEmpty()) {
            lock(ids).forEach(variant -> variant.setStock(variant.getStock() + 1));
        }
    }

    public void take(Map<UUID, Integer> quantities) {
        List<ProductVariant> locked = lock(quantities.keySet());
        if (locked.size() != quantities.size()
                || locked.stream().anyMatch(variant -> variant.getStock() < quantities.get(variant.getId()))) {
            throw ApiException.conflict("Not enough stock");
        }
        locked.forEach(variant -> variant.setStock(variant.getStock() - quantities.get(variant.getId())));
    }

    public void putBack(Map<UUID, Integer> quantities) {
        List<ProductVariant> locked = lock(quantities.keySet());
        locked.forEach(variant -> variant.setStock(variant.getStock() + quantities.get(variant.getId())));
        variants.flush();
        if (!locked.isEmpty()) {
            events.publishEvent(new ProductChanged(locked.stream()
                    .map(variant -> variant.getProduct().getId())
                    .collect(Collectors.toSet())));
        }
    }

    private List<ProductVariant> lock(Collection<UUID> ids) {
        List<ProductVariant> locked = variants.lockByIds(ids);
        locked.forEach(entityManager::refresh);
        return locked;
    }
}
