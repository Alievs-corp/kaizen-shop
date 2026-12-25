package az.kaizenshop.catalog.admin;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.Set;
import java.util.UUID;

public record AdminProductBulkRequest(
        @NotEmpty @Size(max = 100) Set<@NotNull UUID> productIds,
        @Valid PriceChange price,
        @Valid StockChange stock) {

    public enum PriceMode {
        SET,
        INCREASE_PERCENT,
        DECREASE_PERCENT
    }

    public enum StockMode {
        SET,
        ADD
    }

    public record PriceChange(
            @NotNull PriceMode mode,
            @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal value) {
    }

    public record StockChange(
            @NotNull StockMode mode,
            @NotNull @Min(-AdminProductRequest.MAX_STOCK) @Max(AdminProductRequest.MAX_STOCK) Integer value) {
    }
}
