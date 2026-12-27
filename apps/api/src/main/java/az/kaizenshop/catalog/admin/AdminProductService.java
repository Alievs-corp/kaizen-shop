package az.kaizenshop.catalog.admin;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.CategoryRepository;
import az.kaizenshop.catalog.CategoryTree;
import az.kaizenshop.catalog.Franchise;
import az.kaizenshop.catalog.FranchiseRepository;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductAttribute;
import az.kaizenshop.catalog.ProductChanged;
import az.kaizenshop.catalog.ProductFilter;
import az.kaizenshop.catalog.ProductPublished;
import az.kaizenshop.catalog.ProductRepository;
import az.kaizenshop.catalog.ProductSellers;
import az.kaizenshop.catalog.ProductSellers.ProductSeller;
import az.kaizenshop.catalog.ProductSpecifications;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.catalog.ProductVariant;
import az.kaizenshop.catalog.ProductVariantRepository;
import az.kaizenshop.catalog.admin.AdminCatalogDtos.AdminProductRow;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.Slugs;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.security.Role;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminProductService {

    static final String ENTITY = "Product";

    private static final int GENERATED_SKU_BASE = 70;

    private final CategoryRepository categories;
    private final FranchiseRepository franchises;
    private final ProductRepository products;
    private final ProductVariantRepository variants;
    private final ProductSellers sellers;
    private final AuditService audit;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public AdminProductService(
            CategoryRepository categories,
            FranchiseRepository franchises,
            ProductRepository products,
            ProductVariantRepository variants,
            ProductSellers sellers,
            AuditService audit,
            ApplicationEventPublisher events,
            Clock clock) {
        this.categories = categories;
        this.franchises = franchises;
        this.products = products;
        this.variants = variants;
        this.sellers = sellers;
        this.audit = audit;
        this.events = events;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminProductRow> list(
            String query,
            String categorySlug,
            ProductStatus status,
            UUID sellerId,
            String sort,
            Integer page,
            Integer size) {
        Set<UUID> categoryIds = null;
        if (hasText(categorySlug)) {
            Category category = categories.findBySlug(categorySlug).orElse(null);
            if (category == null) {
                return PageResponse.empty(page, size);
            }
            categoryIds = new CategoryTree(categories.findAll()).withDescendants(category.getId());
        }
        ProductFilter filter = new ProductFilter(query, categoryIds, null, null, null, null, null, null, status);
        Specification<Product> specification =
                ProductSpecifications.matching(filter).and(AdminProductSort.parse(sort).ordering());
        if (sellerId != null) {
            specification = specification.and(ProductSpecifications.soldBy(sellerId));
        }
        Page<Product> found = products.findAll(specification, PageResponse.request(page, size, Sort.unsorted()));
        Map<UUID, ProductSeller> owners =
                sellers.refs(found.stream().map(Product::getSellerId).toList());
        return PageResponse.of(found, product -> AdminProductRow.from(product, owners.get(product.getSellerId())));
    }

    @Transactional(readOnly = true)
    public AdminProductDetail get(UUID id) {
        return detail(find(id));
    }

    @Transactional
    public AdminProductDetail create(AdminProductRequest request) {
        Product product = new Product();
        applySeller(product, request.sellerId());
        return create(product, request);
    }

    @Transactional
    public AdminProductDetail createOwned(UUID sellerId, AdminProductRequest request) {
        Product product = new Product();
        product.setSellerId(sellerId);
        return create(product, request);
    }

    @Transactional(readOnly = true)
    public AdminProductDetail getOwned(UUID sellerId, UUID id) {
        return detail(findOwned(sellerId, id));
    }

    @Transactional
    public AdminProductDetail updateOwned(
            UUID sellerId, UUID id, Function<AdminProductDetail, AdminProductRequest> edit) {
        Product product = lockOwned(sellerId, id);
        return update(product, edit.apply(detail(product)));
    }

    @Transactional
    public AdminProductDetail restockOwned(UUID sellerId, UUID id, List<StockLevel> levels) {
        Product product = lockOwned(sellerId, id);
        AdminProductDetail before = detail(product);
        Map<UUID, ProductVariant> existing = product.getVariants().stream()
                .collect(Collectors.toMap(ProductVariant::getId, Function.identity()));
        Set<UUID> seen = new HashSet<>();
        for (int index = 0; index < levels.size(); index++) {
            StockLevel level = levels.get(index);
            ProductVariant variant = existing.get(level.id());
            if (variant == null) {
                throw ApiException.notFound("Variant not found");
            }
            if (!seen.add(level.id())) {
                throw ApiException.invalid("variants[" + index + "].id", "Variant is listed twice");
            }
            if (level.previousStock() != null && level.previousStock() != variant.getStock()) {
                throw ApiException.invalid("variants[" + index + "].stock", "Stock has changed meanwhile");
            }
            variant.setStock(level.stock());
        }
        product.refreshPrice();
        product.setUpdatedAt(Instant.now(clock));
        products.flush();
        AdminProductDetail after = detail(product);
        audit.record("PRODUCT_STOCK", ENTITY, id, before, after);
        events.publishEvent(new ProductChanged(Set.of(id)));
        return after;
    }

    public record StockLevel(
            @NotNull UUID id,
            @NotNull @Min(0) @Max(AdminProductRequest.MAX_STOCK) Integer stock,
            Integer previousStock) {
    }

    private AdminProductDetail create(Product product, AdminProductRequest request) {
        product.setSlug(slugFor(request, product.getId()));
        apply(product, request);
        AdminProductDetail after = detail(products.saveAndFlush(product));
        audit.record("PRODUCT_CREATE", ENTITY, after.id(), null, after);
        announce(null, after);
        return after;
    }

    @Transactional
    public AdminProductDetail update(UUID id, AdminProductRequest request) {
        variants.lockByProductIds(List.of(id));
        Product product = find(id);
        return update(product, request);
    }

    private AdminProductDetail update(Product product, AdminProductRequest request) {
        UUID id = product.getId();
        AdminProductDetail before = detail(product);
        applySeller(product, request.sellerId());
        product.setSlug(slugFor(request, id));
        dropMissingVariants(product, request);
        apply(product, request);
        product.setUpdatedAt(Instant.now(clock));
        products.flush();
        AdminProductDetail after = detail(product);
        audit.record("PRODUCT_UPDATE", ENTITY, id, before, after);
        events.publishEvent(new ProductChanged(Set.of(id)));
        announce(before, after);
        return after;
    }

    @Transactional
    public AdminProductDetail changeStatus(UUID id, ProductStatus status) {
        variants.lockByProductIds(List.of(id));
        Product product = find(id);
        AdminProductDetail before = detail(product);
        product.setStatus(status);
        requireSellable(product);
        products.flush();
        AdminProductDetail after = detail(product);
        audit.record("PRODUCT_STATUS", ENTITY, id, before, after);
        events.publishEvent(new ProductChanged(Set.of(id)));
        announce(before, after);
        return after;
    }

    private void announce(AdminProductDetail before, AdminProductDetail after) {
        boolean unpublished = before == null || before.status() == ProductStatus.DRAFT;
        if (unpublished && after.status() == ProductStatus.ACTIVE && after.isNew()) {
            events.publishEvent(new ProductPublished(after.id()));
        }
    }

    private void apply(Product product, AdminProductRequest request) {
        product.setCategory(categories.findById(request.categoryId())
                .orElseThrow(() -> ApiException.invalid("categoryId", "Category not found")));
        product.setFranchise(franchise(request.franchiseId()));
        product.setName(request.name().toText());
        product.setDescription(
                request.description() == null ? LocalizedText.empty() : request.description().toText());
        product.setStatus(request.status());
        product.setNewArrival(request.isNew());
        replace(product.getImages(), request.images().stream().map(String::trim).distinct().toList());
        replace(product.getAttributes(), request.attributes().stream()
                .map(item -> new ProductAttribute(item.name().toText(), item.value().toText()))
                .toList());
        applyVariants(product, request.variants());
        requireSellable(product);
    }

    private Franchise franchise(UUID id) {
        if (id == null) {
            return null;
        }
        return franchises.findById(id)
                .orElseThrow(() -> ApiException.invalid("franchiseId", "Anime universe not found"));
    }

    private void dropMissingVariants(Product product, AdminProductRequest request) {
        Set<UUID> kept = request.variants().stream()
                .map(AdminProductRequest.Variant::id)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (product.getVariants().removeIf(variant -> !kept.contains(variant.getId()))) {
            products.flush();
        }
    }

    private void applyVariants(Product product, List<AdminProductRequest.Variant> requested) {
        Map<UUID, ProductVariant> existing = product.getVariants().stream()
                .collect(Collectors.toMap(ProductVariant::getId, Function.identity()));
        Set<String> skus = new HashSet<>();
        Set<UUID> seen = new HashSet<>();
        for (int index = 0; index < requested.size(); index++) {
            AdminProductRequest.Variant item = requested.get(index);
            String path = "variants[" + index + "].";
            if (item.id() != null && (!existing.containsKey(item.id()) || !seen.add(item.id()))) {
                throw ApiException.invalid(path + "id", "Variant not found");
            }
            if (requested.size() > 1 && (item.name() == null || !hasText(item.name().az()))) {
                throw ApiException.invalid(path + "name.az", "Each of several variants needs a name");
            }
            if (item.compareAtPrice() != null && item.compareAtPrice().compareTo(item.price()) <= 0) {
                throw ApiException.invalid(path + "compareAtPrice", "Must be higher than the price");
            }
            ProductVariant variant = item.id() == null ? new ProductVariant() : existing.get(item.id());
            String sku = hasText(item.sku())
                    ? item.sku().trim()
                    : generatedSku(product.getSlug(), variant.getId(), requested, skus);
            if (!skus.add(sku) || skuTaken(sku, variant.getId())) {
                throw ApiException.invalid(path + "sku", "SKU already in use");
            }
            variant.setSku(sku);
            variant.setName(item.name() == null ? LocalizedText.empty() : item.name().toText());
            variant.setPrice(Money.of(item.price()));
            variant.setCompareAtPrice(Money.nullable(item.compareAtPrice()));
            applyStock(variant, item, path);
            variant.setActive(item.enabled());
            if (item.id() == null) {
                product.addVariant(variant);
            }
            variant.setPosition(index);
        }
        product.getVariants().sort(Comparator.comparingInt(ProductVariant::getPosition));
        product.refreshPrice();
    }

    private static void applyStock(ProductVariant variant, AdminProductRequest.Variant item, String path) {
        boolean untouched = item.id() != null && item.stock().equals(item.previousStock());
        if (untouched || (item.id() != null && item.stock() == variant.getStock())) {
            return;
        }
        if (item.id() != null && !Integer.valueOf(variant.getStock()).equals(item.previousStock())) {
            throw ApiException.invalid(path + "stock", "Stock has changed meanwhile");
        }
        variant.setStock(item.stock());
    }

    private String generatedSku(
            String slug, UUID variantId, List<AdminProductRequest.Variant> requested, Set<String> used) {
        Set<String> reserved = requested.stream()
                .map(AdminProductRequest.Variant::sku)
                .filter(AdminProductService::hasText)
                .map(String::trim)
                .collect(Collectors.toSet());
        String base = slug.substring(0, Math.min(slug.length(), GENERATED_SKU_BASE)).toUpperCase(Locale.ROOT);
        int counter = 1;
        String candidate = base + "-" + counter;
        while (used.contains(candidate) || reserved.contains(candidate) || skuTaken(candidate, variantId)) {
            candidate = base + "-" + ++counter;
        }
        return candidate;
    }

    private boolean skuTaken(String sku, UUID variantId) {
        return variants.findBySku(sku)
                .filter(other -> !other.getId().equals(variantId))
                .isPresent();
    }

    private static void requireSellable(Product product) {
        if (product.getStatus() == ProductStatus.ACTIVE && product.activeVariants().isEmpty()) {
            throw ApiException.invalid("status", "An active product needs an active variant");
        }
    }

    private String slugFor(AdminProductRequest request, UUID id) {
        if (!hasText(request.slug())) {
            return Slugs.unique(request.name().az(), candidate -> slugTaken(candidate, id));
        }
        String slug = Slugs.of(request.slug());
        if (slugTaken(slug, id)) {
            throw ApiException.conflict("Slug already in use");
        }
        return slug;
    }

    private boolean slugTaken(String slug, UUID id) {
        return products.findBySlug(slug)
                .filter(other -> !other.getId().equals(id))
                .isPresent();
    }

    private void applySeller(Product product, SellerChoice choice) {
        requireSellerAccess(product, choice);
        if (choice == null || Objects.equals(choice.id(), product.getSellerId())) {
            return;
        }
        if (choice.id() != null && !sellers.exists(choice.id())) {
            throw ApiException.invalid("sellerId", "Seller not found");
        }
        product.setSellerId(choice.id());
    }

    private static void requireSellerAccess(Product product, SellerChoice choice) {
        boolean changed = choice != null && !Objects.equals(choice.id(), product.getSellerId());
        if (changed && CurrentUser.get().role() != Role.ADMIN) {
            throw ApiException.forbidden("Only an administrator can change the seller");
        }
    }

    private Product lockOwned(UUID sellerId, UUID id) {
        if (!products.existsByIdAndSellerId(id, sellerId)) {
            throw ApiException.notFound("Product not found");
        }
        variants.lockByProductIds(List.of(id));
        return findOwned(sellerId, id);
    }

    private Product findOwned(UUID sellerId, UUID id) {
        return products.findByIdAndSellerId(id, sellerId)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
    }

    private AdminProductDetail detail(Product product) {
        return AdminProductDetail.from(product, sellers.ref(product.getSellerId()));
    }

    private Product find(UUID id) {
        return products.findById(id).orElseThrow(() -> ApiException.notFound("Product not found"));
    }

    private static <T> void replace(List<T> target, List<T> values) {
        if (!target.equals(values)) {
            target.clear();
            target.addAll(values);
        }
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
