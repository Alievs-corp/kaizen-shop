package az.kaizenshop.seller;

import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductAttribute;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.catalog.admin.AdminProductDetail;
import az.kaizenshop.catalog.admin.AdminProductRequest;
import az.kaizenshop.catalog.admin.AdminProductRequest.Attribute;
import az.kaizenshop.catalog.admin.AdminProductRequest.ProductState;
import az.kaizenshop.catalog.admin.AdminProductRequest.Variant;
import az.kaizenshop.catalog.admin.AdminProductService.StockLevel;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class SellerProductDtos {

    private SellerProductDtos() {
    }

    public record SellerProductRequest(
            @NotNull @Valid AdminProductRequest.Name name,
            @Valid AdminProductRequest.Description description,
            @NotNull UUID categoryId,
            UUID franchiseId,
            @Size(max = 12)
                    List<@NotBlank @Size(max = 500) @Pattern(regexp = AdminProductRequest.IMAGE_ADDRESS) String> images,
            @Size(max = 30) List<@NotNull @Valid Attribute> attributes,
            @NotEmpty @Size(max = 100) List<@NotNull @Valid Variant> variants) {

        AdminProductRequest with(ProductState state) {
            return new AdminProductRequest(
                    name, description, categoryId, franchiseId, state, images, attributes, variants);
        }
    }

    public record StockRequest(@NotEmpty @Size(max = 100) List<@NotNull @Valid StockLevel> variants) {
    }

    public record SellerProductRow(
            UUID id,
            String name,
            String slug,
            ProductStatus status,
            BigDecimal price,
            int stock,
            String image,
            Instant updatedAt) {

        static SellerProductRow from(Product product) {
            return new SellerProductRow(
                    product.getId(),
                    product.getName().current(),
                    product.getSlug(),
                    product.getStatus(),
                    Money.of(product.getPrice()),
                    product.totalStock(),
                    product.primaryImage(),
                    product.getUpdatedAt());
        }
    }

    public record SellerProduct(
            UUID id,
            String slug,
            LocalizedText name,
            LocalizedText description,
            UUID categoryId,
            UUID franchiseId,
            ProductStatus status,
            boolean isNew,
            List<String> images,
            List<ProductAttribute> attributes,
            List<AdminProductDetail.Variant> variants,
            Instant updatedAt) {

        static SellerProduct from(AdminProductDetail product) {
            return new SellerProduct(
                    product.id(),
                    product.slug(),
                    product.name(),
                    product.description(),
                    product.categoryId(),
                    product.franchiseId(),
                    product.status(),
                    product.isNew(),
                    product.images(),
                    product.attributes(),
                    product.variants(),
                    product.updatedAt());
        }
    }
}
