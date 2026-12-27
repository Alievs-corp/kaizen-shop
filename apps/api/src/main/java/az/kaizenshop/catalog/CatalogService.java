package az.kaizenshop.catalog;

import az.kaizenshop.catalog.CatalogDtos.CatalogStats;
import az.kaizenshop.catalog.CatalogDtos.CategoryResponse;
import az.kaizenshop.catalog.CatalogDtos.FranchiseResponse;
import az.kaizenshop.catalog.CatalogDtos.NamedRef;
import az.kaizenshop.catalog.CatalogDtos.ProductDetail;
import az.kaizenshop.catalog.CatalogDtos.ProductPlace;
import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import az.kaizenshop.catalog.CatalogDtos.ProductSummary;
import az.kaizenshop.catalog.CatalogDtos.PurchasableVariant;
import az.kaizenshop.catalog.CatalogDtos.Suggestions;
import az.kaizenshop.catalog.CatalogDtos.VariantRef;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.PageResponse;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CatalogService {

    private static final int DEFAULT_SIMILAR = 8;
    private static final int MAX_SIMILAR = 24;
    private static final int MIN_SUGGESTION_TEXT = 2;
    private static final int MAX_SUGGESTION_TEXT = 80;
    private static final int SUGGESTED_PRODUCTS = 6;
    private static final int SUGGESTED_GROUPS = 3;

    private final CategoryRepository categories;
    private final FranchiseRepository franchises;
    private final ProductRepository products;
    private final ProductVariantRepository variants;

    public CatalogService(
            CategoryRepository categories,
            FranchiseRepository franchises,
            ProductRepository products,
            ProductVariantRepository variants) {
        this.categories = categories;
        this.franchises = franchises;
        this.products = products;
        this.variants = variants;
    }

    public List<CategoryResponse> categories() {
        CategoryTree tree = tree();
        Map<UUID, Long> counts = IdCount.toMap(products.countByCategory(ProductStatus.ACTIVE));
        return tree.visible().stream()
                .map(category -> CategoryResponse.from(category, tree.total(category.getId(), counts)))
                .toList();
    }

    public List<FranchiseResponse> franchises() {
        Map<UUID, Long> counts = IdCount.toMap(products.countByFranchise(ProductStatus.ACTIVE));
        return franchises.findByActiveTrueOrderBySortOrderAscSlugAsc().stream()
                .map(franchise -> FranchiseResponse.from(franchise, counts.getOrDefault(franchise.getId(), 0L)))
                .toList();
    }

    public PageResponse<ProductSummary> search(ProductSearch search) {
        if (search.ids() != null && search.ids().size() > PageResponse.MAX_SIZE) {
            throw ApiException.invalid("ids", "At most " + PageResponse.MAX_SIZE + " ids are allowed");
        }
        Set<UUID> categoryIds = null;
        if (hasText(search.category())) {
            CategoryTree tree = tree();
            Category category = tree.visible().stream()
                    .filter(candidate -> candidate.getSlug().equals(search.category()))
                    .findFirst()
                    .orElse(null);
            if (category == null) {
                return PageResponse.empty(search.page(), search.size());
            }
            categoryIds = tree.withDescendants(category.getId());
        }
        UUID franchiseId = null;
        if (hasText(search.franchise())) {
            Franchise franchise = franchises.findBySlug(search.franchise())
                    .filter(Franchise::isActive)
                    .orElse(null);
            if (franchise == null) {
                return PageResponse.empty(search.page(), search.size());
            }
            franchiseId = franchise.getId();
        }
        ProductFilter filter = new ProductFilter(
                search.q(),
                categoryIds,
                franchiseId,
                search.minPrice(),
                search.maxPrice(),
                search.inStock(),
                search.isNew(),
                search.ids(),
                ProductStatus.ACTIVE);
        PageRequest pageable =
                PageResponse.request(search.page(), search.size(), ProductSort.parse(search.sort()).sort());
        return PageResponse.of(
                products.findAll(ProductSpecifications.matching(filter), pageable), ProductSummary::from);
    }

    public Suggestions suggestions(String text) {
        String query = text == null ? "" : text.strip();
        if (query.length() < MIN_SUGGESTION_TEXT) {
            return Suggestions.none();
        }
        String wanted = query.substring(0, Math.min(query.length(), MAX_SUGGESTION_TEXT));
        List<Product> found = products.findBy(
                ProductSpecifications.suggestedFor(wanted), matches -> matches.limit(SUGGESTED_PRODUCTS).all());
        return new Suggestions(
                found.stream().map(ProductSummary::from).toList(),
                tree().visible().stream()
                        .filter(category -> ProductSpecifications.mentions(category.getName(), wanted))
                        .limit(SUGGESTED_GROUPS)
                        .map(NamedRef::of)
                        .toList(),
                franchises.findByActiveTrueOrderBySortOrderAscSlugAsc().stream()
                        .filter(franchise -> ProductSpecifications.mentions(franchise.getName(), wanted))
                        .limit(SUGGESTED_GROUPS)
                        .map(NamedRef::of)
                        .toList());
    }

    public Set<UUID> activeProductIds(Collection<UUID> ids) {
        return ids.isEmpty() ? Set.of() : Set.copyOf(products.findIds(ids, ProductStatus.ACTIVE));
    }

    public List<ProductDetail> named(Collection<String> words, int limit) {
        if (words.isEmpty()) {
            return List.of();
        }
        Sort order = Sort.by(Sort.Order.desc("popularity"), Sort.Order.asc("slug"));
        return products.findAll(ProductSpecifications.named(words), PageRequest.of(0, limit, order)).stream()
                .map(ProductDetail::from)
                .toList();
    }

    public ProductDetail product(String slug) {
        return ProductDetail.from(activeProduct(slug));
    }

    public List<ProductSummary> similar(String slug, Integer limit) {
        Product product = activeProduct(slug);
        int size = limit == null || limit <= 0 ? DEFAULT_SIMILAR : Math.min(limit, MAX_SIMILAR);
        UUID franchiseId = product.getFranchise() == null ? null : product.getFranchise().getId();
        return products
                .findSimilar(
                        product.getId(),
                        product.getCategory().getId(),
                        franchiseId,
                        ProductStatus.ACTIVE,
                        PageRequest.ofSize(size))
                .stream()
                .map(ProductSummary::from)
                .toList();
    }

    public List<PurchasableVariant> purchasableVariants(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        CategoryTree tree = tree();
        return variants.findByIdInAndActiveTrueAndProductStatus(ids, ProductStatus.ACTIVE).stream()
                .map(variant -> PurchasableVariant.from(
                        variant, tree.withAncestors(variant.getProduct().getCategory())))
                .toList();
    }

    public UUID activeProductId(String slug) {
        return activeProduct(slug).getId();
    }

    public boolean isActive(UUID productId) {
        return products.findById(productId)
                .filter(product -> product.getStatus() == ProductStatus.ACTIVE)
                .isPresent();
    }

    public Map<UUID, ProductRef> productRefs(Set<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return products.findAllById(ids).stream()
                .collect(Collectors.toMap(Product::getId, ProductRef::from));
    }

    public Map<UUID, ProductPlace> places(Set<UUID> ids) {
        return ids.isEmpty()
                ? Map.of()
                : products.findAllById(ids).stream()
                        .collect(Collectors.toMap(Product::getId, ProductPlace::from));
    }

    public Set<UUID> inStock(Set<UUID> ids) {
        if (ids.isEmpty()) {
            return Set.of();
        }
        return products.findAllById(ids).stream()
                .filter(CatalogService::isInStock)
                .map(Product::getId)
                .collect(Collectors.toSet());
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public boolean lockedInStock(UUID productId) {
        variants.lockByProductIds(List.of(productId));
        return products.findById(productId)
                .filter(product -> product.getStatus() == ProductStatus.ACTIVE)
                .map(CatalogService::isInStock)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
    }

    public Map<UUID, VariantRef> variantRefs(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return variants.findByIdIn(ids).stream()
                .collect(Collectors.toMap(ProductVariant::getId, VariantRef::from));
    }

    public boolean categoryExists(UUID id) {
        return categories.existsById(id);
    }

    public boolean franchiseExists(UUID id) {
        return franchises.existsById(id);
    }

    public CatalogStats stats() {
        return new CatalogStats(
                products.count(),
                products.countByStatus(ProductStatus.ACTIVE),
                products.countByStockBetween(ProductStatus.ACTIVE, 0, 0),
                products.countByStockBetween(ProductStatus.ACTIVE, 1, StockStatus.LOW_STOCK_LIMIT),
                categories.count(),
                franchises.count());
    }

    private CategoryTree tree() {
        return new CategoryTree(categories.findAllByOrderBySortOrderAscSlugAsc());
    }

    private Product activeProduct(String slug) {
        return products.findBySlugAndStatus(slug, ProductStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
    }

    private static boolean isInStock(Product product) {
        return product.getStatus() == ProductStatus.ACTIVE && product.totalStock() > 0;
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
