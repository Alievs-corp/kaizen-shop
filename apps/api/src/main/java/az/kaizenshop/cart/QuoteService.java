package az.kaizenshop.cart;

import az.kaizenshop.cart.CartDtos.Quote;
import az.kaizenshop.cart.CartDtos.QuoteItem;
import az.kaizenshop.cart.CartDtos.QuoteLine;
import az.kaizenshop.catalog.CatalogDtos.PurchasableVariant;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.catalog.StockStatus;
import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

@Service
public class QuoteService {

    private final CatalogService catalog;

    public QuoteService(CatalogService catalog) {
        this.catalog = catalog;
    }

    public Quote quote(List<QuoteItem> items) {
        Map<UUID, Integer> requested = new LinkedHashMap<>();
        items.forEach(item -> requested.merge(item.variantId(), item.quantity(), Integer::sum));
        Map<UUID, PurchasableVariant> available = catalog.purchasableVariants(requested.keySet()).stream()
                .collect(Collectors.toMap(PurchasableVariant::variantId, Function.identity()));
        List<QuoteLine> lines = new ArrayList<>();
        requested.forEach((variantId, quantity) -> {
            PurchasableVariant variant = available.get(variantId);
            if (variant != null) {
                lines.add(line(variant, quantity));
            }
        });
        BigDecimal subtotal = lines.stream()
                .map(QuoteLine::lineTotal)
                .reduce(Money.zero(), BigDecimal::add);
        return new Quote(List.copyOf(lines), Money.of(subtotal), Money.of(subtotal), Money.CURRENCY);
    }

    private static QuoteLine line(PurchasableVariant variant, int requestedQuantity) {
        int stock = Math.max(variant.stock(), 0);
        int quantity = Math.min(requestedQuantity, stock);
        return new QuoteLine(
                variant.variantId(),
                variant.productId(),
                variant.slug(),
                variant.name(),
                variant.variantName(),
                variant.imageUrl(),
                variant.unitPrice(),
                quantity,
                Money.times(variant.unitPrice(), quantity),
                stock,
                StockStatus.of(stock));
    }
}
