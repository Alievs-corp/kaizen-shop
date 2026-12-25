package az.kaizenshop.mysterybox;

import az.kaizenshop.catalog.Accents;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record AdminMysteryBoxRequest(
        @Size(max = 160) String slug,
        @NotNull @Valid Name name,
        @Valid Description description,
        UUID franchiseId,
        @NotNull @Pattern(regexp = Accents.PATTERN) String accent,
        @Size(max = 500) @Pattern(regexp = "https?://\\S+|/(?!/)\\S*") String imageUrl,
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal price,
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal approximateValue,
        @NotNull @Min(1) @Max(20) Integer itemCount,
        @Min(1) @Max(1_000_000) Integer seriesLimit,
        @NotNull @Min(0) Integer sortOrder,
        @NotNull Boolean active,
        @NotNull @Size(max = 200) List<@NotNull @Valid Item> pool) {

    public record Name(
            @NotBlank @Size(max = 160) String az, @Size(max = 160) String ru, @Size(max = 160) String en) {
    }

    public record Description(
            @Size(max = 2000) String az, @Size(max = 2000) String ru, @Size(max = 2000) String en) {
    }

    public record Item(@NotNull UUID variantId, @NotNull @Min(1) @Max(100) Integer weight) {
    }
}
