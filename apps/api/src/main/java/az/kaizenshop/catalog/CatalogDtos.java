package az.kaizenshop.catalog;

import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record CategoryResponse(
            UUID id,
            UUID parentId,
            String slug,
            String name,
            String imageUrl,
            String accent,
            long productCount,
            int sortOrder) {

        static CategoryResponse from(Category category, long productCount) {
            return new CategoryResponse(
                    category.getId(),
                    category.getParent() == null ? null : category.getParent().getId(),
                    category.getSlug(),
                    category.getName().current(),
                    category.getImageUrl(),
                    category.getAccent(),
                    productCount,
                    category.getSortOrder());
        }
    }

    public record FranchiseResponse(UUID id, String slug, String name, String accent, long productCount) {

        static FranchiseResponse from(Franchise franchise, long productCount) {
            return new FranchiseResponse(
                    franchise.getId(),
                    franchise.getSlug(),
                    franchise.getName().current(),
                    franchise.getAccent(),
                    productCount);
        }
    }

    public record NamedRef(UUID id, String slug, String name) {

        static NamedRef of(Category category) {
            return new NamedRef(category.getId(), category.getSlug(), category.getName().current());
        }

        static NamedRef of(Franchise franchise) {
            return franchise == null
                    ? null
                    : new NamedRef(franchise.getId(), franchise.getSlug(), franchise.getName().current());
        }
    }

    private record Offer(UUID variantId, BigDecimal price, BigDecimal compareAtPrice) {

        static Offer of(Product product) {
            return product.defaultVariant()
                    .map(variant -> new Offer(
                            variant.getId(),
                            Money.of(variant.getPrice()),
                            Money.nullable(variant.getCompareAtPrice())))
                    .orElseGet(() -> new Offer(null, Money.of(product.getPrice()), null));
        }
    }

    public record ProductSummary(
            UUID id,
            String slug,
            String name,
            NamedRef category,
            NamedRef franchise,
            String imageUrl,
            BigDecimal price,
            BigDecimal compareAtPrice,
            UUID defaultVariantId,
            StockStatus stockStatus,
            boolean isNew,
            double rating,
            int ratingCount) {

        static ProductSummary from(Product product) {
            Offer offer = Offer.of(product);
            return new ProductSummary(
                    product.getId(),
                    product.getSlug(),
                    product.getName().current(),
                    NamedRef.of(product.getCategory()),
                    NamedRef.of(product.getFranchise()),
                    product.primaryImage(),
                    offer.price(),
                    offer.compareAtPrice(),
                    offer.variantId(),
                    StockStatus.of(product.totalStock()),
                    product.isNewArrival(),
                    product.getRating().doubleValue(),
                    product.getRatingCount());
        }
    }

    public record Suggestions(List<ProductSummary> products, List<NamedRef> categories, List<NamedRef> franchises) {

        static Suggestions none() {
            return new Suggestions(List.of(), List.of(), List.of());
        }
    }

    public record AttributeResponse(String name, String value) {

        static AttributeResponse from(ProductAttribute attribute) {
            return new AttributeResponse(attribute.name().current(), attribute.value().current());
        }
    }

    public record VariantResponse(
            UUID id,
            String sku,
            String name,
            BigDecimal price,
            BigDecimal compareAtPrice,
            int stock,
            StockStatus stockStatus) {

        static VariantResponse from(ProductVariant variant) {
            return new VariantResponse(
                    variant.getId(),
                    variant.getSku(),
                    variant.getName().current(),
                    Money.of(variant.getPrice()),
                    Money.nullable(variant.getCompareAtPrice()),
                    variant.getStock(),
                    StockStatus.of(variant.getStock()));
        }
    }

    public record ProductDetail(
            UUID id,
            String slug,
            String name,
            NamedRef category,
            NamedRef franchise,
            String imageUrl,
            BigDecimal price,
            BigDecimal compareAtPrice,
            UUID defaultVariantId,
            StockStatus stockStatus,
            boolean isNew,
            double rating,
            int ratingCount,
            String description,
            List<String> images,
            List<AttributeResponse> attributes,
            List<VariantResponse> variants) {

        static ProductDetail from(Product product) {
            ProductSummary summary = ProductSummary.from(product);
            return new ProductDetail(
                    summary.id(),
                    summary.slug(),
                    summary.name(),
                    summary.category(),
                    summary.franchise(),
                    summary.imageUrl(),
                    summary.price(),
                    summary.compareAtPrice(),
                    summary.defaultVariantId(),
                    summary.stockStatus(),
                    summary.isNew(),
                    summary.rating(),
                    summary.ratingCount(),
                    product.getDescription().current(),
                    List.copyOf(product.getImages()),
                    product.getAttributes().stream().map(AttributeResponse::from).toList(),
                    product.activeVariants().stream().map(VariantResponse::from).toList());
        }
    }

    public record PurchasableVariant(
            UUID variantId,
            UUID productId,
            String slug,
            String name,
            String variantName,
            String imageUrl,
            BigDecimal unitPrice,
            int stock,
            Set<UUID> categoryIds,
            UUID franchiseId) {

        static PurchasableVariant from(ProductVariant variant, Set<UUID> categoryIds) {
            Product product = variant.getProduct();
            return new PurchasableVariant(
                    variant.getId(),
                    product.getId(),
                    product.getSlug(),
                    product.getName().current(),
                    variant.getName().current(),
                    product.primaryImage(),
                    Money.of(variant.getPrice()),
                    variant.getStock(),
                    categoryIds,
                    product.getFranchise() == null ? null : product.getFranchise().getId());
        }
    }

    public record ProductRef(UUID id, String slug, String name, String imageUrl, boolean active) {

        static ProductRef from(Product product) {
            return new ProductRef(
                    product.getId(),
                    product.getSlug(),
                    product.getName().current(),
                    product.primaryImage(),
                    product.getStatus() == ProductStatus.ACTIVE);
        }
    }

    public record VariantRef(
            UUID variantId,
            UUID productId,
            String slug,
            String name,
            String variantName,
            String imageUrl,
            BigDecimal price,
            int stock,
            boolean onSale) {

        static VariantRef from(ProductVariant variant) {
            Product product = variant.getProduct();
            return new VariantRef(
                    variant.getId(),
                    product.getId(),
                    product.getSlug(),
                    product.getName().current(),
                    variant.getName().current(),
                    product.primaryImage(),
                    Money.of(variant.getPrice()),
                    variant.getStock(),
                    variant.isActive() && product.getStatus() == ProductStatus.ACTIVE);
        }

        public boolean inStock() {
            return onSale && stock > 0;
        }
    }

    public record ProductPlace(UUID productId, String name, UUID categoryId, String categoryName) {

        static ProductPlace from(Product product) {
            Category category = product.getCategory();
            return new ProductPlace(
                    product.getId(), product.getName().current(), category.getId(), category.getName().current());
        }
    }

    public record CatalogStats(
            long productCount,
            long activeProductCount,
            long outOfStockCount,
            long lowStockCount,
            long categoryCount,
            long franchiseCount) {
    }
}
