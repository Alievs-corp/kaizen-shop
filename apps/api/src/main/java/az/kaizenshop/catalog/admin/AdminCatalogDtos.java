package az.kaizenshop.catalog.admin;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductSellers.ProductSeller;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class AdminCatalogDtos {

    private AdminCatalogDtos() {
    }

    public record AdminCategory(
            UUID id,
            UUID parentId,
            String slug,
            LocalizedText name,
            String accent,
            String imageUrl,
            int sortOrder,
            boolean active,
            long productCount) {

        static AdminCategory from(Category category, long productCount) {
            return new AdminCategory(
                    category.getId(),
                    category.getParent() == null ? null : category.getParent().getId(),
                    category.getSlug(),
                    category.getName(),
                    category.getAccent(),
                    category.getImageUrl(),
                    category.getSortOrder(),
                    category.isActive(),
                    productCount);
        }
    }

    public record AdminProductRow(
            UUID id,
            String slug,
            String name,
            String categoryName,
            String franchiseName,
            ProductSeller seller,
            BigDecimal price,
            int stock,
            ProductStatus status,
            String imageUrl,
            Instant updatedAt) {

        static AdminProductRow from(Product product, ProductSeller seller) {
            return new AdminProductRow(
                    product.getId(),
                    product.getSlug(),
                    product.getName().current(),
                    product.getCategory().getName().current(),
                    product.getFranchise() == null ? null : product.getFranchise().getName().current(),
                    seller,
                    Money.of(product.getPrice()),
                    product.totalStock(),
                    product.getStatus(),
                    product.primaryImage(),
                    product.getUpdatedAt());
        }
    }
}
