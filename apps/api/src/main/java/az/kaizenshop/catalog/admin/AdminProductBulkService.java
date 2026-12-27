package az.kaizenshop.catalog.admin;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductChanged;
import az.kaizenshop.catalog.ProductRepository;
import az.kaizenshop.catalog.ProductSellers;
import az.kaizenshop.catalog.ProductSellers.ProductSeller;
import az.kaizenshop.catalog.ProductVariant;
import az.kaizenshop.catalog.ProductVariantRepository;
import az.kaizenshop.catalog.admin.AdminProductBulkRequest.PriceChange;
import az.kaizenshop.catalog.admin.AdminProductBulkRequest.PriceMode;
import az.kaizenshop.catalog.admin.AdminProductBulkRequest.StockChange;
import az.kaizenshop.catalog.admin.AdminProductBulkRequest.StockMode;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminProductBulkService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final BigDecimal MIN_PRICE = new BigDecimal(AdminProductRequest.MIN_PRICE);
    private static final BigDecimal MAX_PRICE = new BigDecimal("9999999999.99");

    private final ProductRepository products;
    private final ProductVariantRepository variants;
    private final ProductSellers sellers;
    private final AuditService audit;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public AdminProductBulkService(
            ProductRepository products,
            ProductVariantRepository variants,
            ProductSellers sellers,
            AuditService audit,
            ApplicationEventPublisher events,
            Clock clock) {
        this.products = products;
        this.variants = variants;
        this.sellers = sellers;
        this.audit = audit;
        this.events = events;
        this.clock = clock;
    }

    @Transactional
    public AdminProductBulkResult apply(AdminProductBulkRequest request) {
        requireChange(request);
        List<ProductVariant> locked = variants.lockByProductIds(request.productIds());
        List<Product> selected = products.findAllById(request.productIds());
        if (selected.size() != request.productIds().size()) {
            throw ApiException.notFound("Product not found");
        }
        Map<UUID, ProductSeller> owners =
                sellers.refs(selected.stream().map(Product::getSellerId).toList());
        Map<UUID, AdminProductDetail> before = selected.stream()
                .map(product -> detail(product, owners))
                .collect(Collectors.toMap(AdminProductDetail::id, Function.identity()));
        for (ProductVariant variant : locked) {
            if (request.price() != null) {
                reprice(variant, request.price());
            }
            if (request.stock() != null) {
                variant.setStock(restock(variant, request.stock()));
            }
        }
        Instant now = Instant.now(clock);
        for (Product product : selected) {
            product.refreshPrice();
            product.setUpdatedAt(now);
        }
        products.flush();
        for (Product product : selected) {
            audit.record(
                    "PRODUCT_BULK_UPDATE",
                    AdminProductService.ENTITY,
                    product.getId(),
                    before.get(product.getId()),
                    detail(product, owners));
        }
        events.publishEvent(new ProductChanged(Set.copyOf(before.keySet())));
        return new AdminProductBulkResult(selected.size(), locked.size());
    }

    private static AdminProductDetail detail(Product product, Map<UUID, ProductSeller> owners) {
        return AdminProductDetail.from(product, owners.get(product.getSellerId()));
    }

    private static void requireChange(AdminProductBulkRequest request) {
        if (request.price() == null && request.stock() == null) {
            throw ApiException.badRequest("Nothing to change");
        }
        PriceChange price = request.price();
        if (price != null && price.mode() == PriceMode.DECREASE_PERCENT && price.value().compareTo(HUNDRED) >= 0) {
            throw ApiException.invalid("price.value", "Must be below 100");
        }
        StockChange stock = request.stock();
        if (stock != null && stock.mode() == StockMode.SET && stock.value() < 0) {
            throw ApiException.invalid("stock.value", "Must not be negative");
        }
    }

    private static void reprice(ProductVariant variant, PriceChange change) {
        BigDecimal price = switch (change.mode()) {
            case SET -> Money.of(change.value());
            case INCREASE_PERCENT -> percentOf(variant.getPrice(), HUNDRED.add(change.value()));
            case DECREASE_PERCENT -> percentOf(variant.getPrice(), HUNDRED.subtract(change.value()));
        };
        if (price.compareTo(MIN_PRICE) < 0 || price.compareTo(MAX_PRICE) > 0) {
            throw ApiException.invalid("price.value", "Price out of range for " + variant.getSku());
        }
        variant.setPrice(price);
        if (variant.getCompareAtPrice() != null && variant.getCompareAtPrice().compareTo(price) <= 0) {
            variant.setCompareAtPrice(null);
        }
    }

    private static BigDecimal percentOf(BigDecimal price, BigDecimal percent) {
        return Money.of(price.multiply(percent).movePointLeft(2));
    }

    private static int restock(ProductVariant variant, StockChange change) {
        int stock = change.mode() == StockMode.SET ? change.value() : variant.getStock() + change.value();
        if (stock < 0 || stock > AdminProductRequest.MAX_STOCK) {
            throw ApiException.invalid("stock.value", "Stock out of range for " + variant.getSku());
        }
        return stock;
    }
}
