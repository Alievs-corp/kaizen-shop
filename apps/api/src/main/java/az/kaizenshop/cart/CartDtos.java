package az.kaizenshop.cart;

import az.kaizenshop.catalog.StockStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public final class CartDtos {

    private CartDtos() {
    }

    public record QuoteRequest(@NotNull @Size(max = 100) List<@NotNull @Valid QuoteItem> items) {
    }

    public record QuoteItem(@NotNull UUID variantId, @NotNull @Min(1) @Max(999) Integer quantity) {
    }

    public record QuoteLine(
            UUID variantId,
            UUID productId,
            String slug,
            String name,
            String variantName,
            String imageUrl,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal,
            int availableQuantity,
            StockStatus stockStatus) {
    }

    public record Quote(List<QuoteLine> lines, BigDecimal subtotal, BigDecimal total, String currency) {
    }
}
