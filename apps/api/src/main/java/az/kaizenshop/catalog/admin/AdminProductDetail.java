package az.kaizenshop.catalog.admin;

import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductAttribute;
import az.kaizenshop.catalog.ProductSellers.ProductSeller;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.catalog.ProductVariant;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AdminProductDetail(
        UUID id,
        String slug,
        LocalizedText name,
        LocalizedText description,
        UUID categoryId,
        UUID franchiseId,
        ProductSeller seller,
        ProductStatus status,
        boolean isNew,
        List<String> images,
        List<ProductAttribute> attributes,
        List<Variant> variants,
        Instant updatedAt) {

    public record Variant(
            UUID id,
            String sku,
            LocalizedText name,
            BigDecimal price,
            BigDecimal compareAtPrice,
            int stock,
            boolean active) {

        static Variant from(ProductVariant variant) {
            return new Variant(
                    variant.getId(),
                    variant.getSku(),
                    variant.getName(),
                    Money.of(variant.getPrice()),
                    Money.nullable(variant.getCompareAtPrice()),
                    variant.getStock(),
                    variant.isActive());
        }
    }

    static AdminProductDetail from(Product product, ProductSeller seller) {
        return new AdminProductDetail(
                product.getId(),
                product.getSlug(),
                product.getName(),
                product.getDescription(),
                product.getCategory().getId(),
                product.getFranchise() == null ? null : product.getFranchise().getId(),
                seller,
                product.getStatus(),
                product.isNewArrival(),
                List.copyOf(product.getImages()),
                List.copyOf(product.getAttributes()),
                product.getVariants().stream().map(Variant::from).toList(),
                product.getUpdatedAt());
    }
}
