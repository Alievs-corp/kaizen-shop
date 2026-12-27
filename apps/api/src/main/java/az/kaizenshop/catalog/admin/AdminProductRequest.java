package az.kaizenshop.catalog.admin;

import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.common.LocalizedText;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record AdminProductRequest(
        @Size(max = 255) String slug,
        @NotNull @Valid Name name,
        @Valid Description description,
        @NotNull UUID categoryId,
        UUID franchiseId,
        @Schema(type = "string", format = "uuid", nullable = true) SellerChoice sellerId,
        @NotNull ProductStatus status,
        boolean isNew,
        @Size(max = 12) List<@NotBlank @Size(max = 500) @Pattern(regexp = IMAGE_ADDRESS) String> images,
        @Size(max = 30) List<@NotNull @Valid Attribute> attributes,
        @NotEmpty @Size(max = 100) List<@NotNull @Valid Variant> variants) {

    public static final int MAX_STOCK = 1_000_000;
    public static final String MIN_PRICE = "0.01";

    public static final String IMAGE_ADDRESS = "https?://\\S+|/(?!/)\\S*";

    public AdminProductRequest {
        images = images == null ? List.of() : images;
        attributes = attributes == null ? List.of() : attributes;
    }

    public AdminProductRequest(
            Name name,
            Description description,
            UUID categoryId,
            UUID franchiseId,
            ProductState state,
            List<String> images,
            List<Attribute> attributes,
            List<Variant> variants) {
        this(
                state.slug(), name, description, categoryId, franchiseId, null, state.status(), state.isNew(), images,
                attributes, variants);
    }

    public record ProductState(String slug, ProductStatus status, boolean isNew) {

        public static final ProductState DRAFT = new ProductState(null, ProductStatus.DRAFT, false);
    }

    public record Name(
            @NotBlank @Size(max = 255) String az, @Size(max = 255) String ru, @Size(max = 255) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record Description(
            @Size(max = 4000) String az, @Size(max = 4000) String ru, @Size(max = 4000) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record Attribute(@NotNull @Valid AttributeName name, @NotNull @Valid AttributeValue value) {
    }

    public record AttributeName(
            @NotBlank @Size(max = 120) String az, @Size(max = 120) String ru, @Size(max = 120) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record AttributeValue(
            @NotBlank @Size(max = 255) String az, @Size(max = 255) String ru, @Size(max = 255) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record VariantName(
            @Size(max = 160) String az, @Size(max = 160) String ru, @Size(max = 160) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record Variant(
            UUID id,
            @Size(max = 80) String sku,
            @Valid VariantName name,
            @NotNull @DecimalMin(MIN_PRICE) @Digits(integer = 10, fraction = 2) BigDecimal price,
            @DecimalMin(MIN_PRICE) @Digits(integer = 10, fraction = 2) BigDecimal compareAtPrice,
            @NotNull @Min(0) @Max(MAX_STOCK) Integer stock,
            Integer previousStock,
            Boolean active) {

        boolean enabled() {
            return active == null || active;
        }
    }
}
