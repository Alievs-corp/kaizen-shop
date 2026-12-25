package az.kaizenshop.mysterybox;

import az.kaizenshop.catalog.CatalogDtos.VariantRef;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record AdminMysteryBox(
        UUID id,
        String slug,
        LocalizedText name,
        LocalizedText description,
        UUID franchiseId,
        String accent,
        String imageUrl,
        BigDecimal price,
        BigDecimal approximateValue,
        int itemCount,
        Integer seriesLimit,
        int soldCount,
        int sortOrder,
        boolean active,
        int availableItems,
        List<Item> pool,
        Instant updatedAt) {

    public record Item(VariantRef variant, int weight) {
    }

    static AdminMysteryBox from(MysteryBox box, Map<UUID, VariantRef> variants) {
        List<Item> items = box.getPool().stream()
                .filter(item -> variants.containsKey(item.variantId()))
                .map(item -> new Item(variants.get(item.variantId()), item.weight()))
                .sorted(Comparator.comparing((Item item) -> item.variant().slug())
                        .thenComparing(item -> item.variant().variantName()))
                .toList();
        return new AdminMysteryBox(
                box.getId(),
                box.getSlug(),
                box.getName(),
                box.getDescription(),
                box.getFranchiseId(),
                box.getAccent(),
                box.getImageUrl(),
                Money.of(box.getPrice()),
                Money.of(box.getApproximateValue()),
                box.getItemCount(),
                box.getSeriesLimit(),
                box.getSoldCount(),
                box.getSortOrder(),
                box.isActive(),
                (int) items.stream().filter(item -> item.variant().inStock()).count(),
                items,
                box.getUpdatedAt());
    }
}
