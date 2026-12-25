package az.kaizenshop.mysterybox;

import az.kaizenshop.catalog.CatalogDtos.FranchiseResponse;
import az.kaizenshop.catalog.CatalogDtos.VariantRef;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class MysteryBoxDtos {

    private MysteryBoxDtos() {
    }

    public record Theme(UUID id, String slug, String name) {

        static Theme from(FranchiseResponse franchise) {
            return franchise == null ? null : new Theme(franchise.id(), franchise.slug(), franchise.name());
        }
    }

    public record BoxSummary(
            UUID id,
            String slug,
            String name,
            Theme theme,
            String accent,
            String imageUrl,
            BigDecimal price,
            BigDecimal approximateValue,
            int itemCount,
            Integer seriesLimit,
            Integer remaining,
            boolean available) {
    }

    public record PossibleItem(UUID productId, String slug, String name, String imageUrl) {

        static PossibleItem from(VariantRef variant) {
            return new PossibleItem(variant.productId(), variant.slug(), variant.name(), variant.imageUrl());
        }
    }

    public record BoxDetail(BoxSummary box, String description, List<PossibleItem> possibleItems) {
    }

    public record BoughtBox(UUID id, String slug, String name, String accent, String imageUrl) {

        static BoughtBox from(MysteryBox box) {
            return new BoughtBox(
                    box.getId(), box.getSlug(), box.getName().current(), box.getAccent(), box.getImageUrl());
        }
    }

    public record RevealedItem(UUID productId, String name, String variantName, String imageUrl) {

        static RevealedItem from(SoldItem item) {
            return new RevealedItem(
                    item.productId(), item.productName().current(), item.variantName().current(), item.imageUrl());
        }
    }

    public record OwnBox(
            UUID id,
            BoughtBox box,
            BigDecimal price,
            MysteryBoxSaleStatus status,
            List<RevealedItem> items,
            Instant createdAt) {
    }
}
