package az.kaizenshop.catalog;

import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(10)
@Profile("local & !production")
public class CatalogDemoSeeder implements ApplicationRunner {

    private final CategoryRepository categories;
    private final FranchiseRepository franchises;
    private final ProductRepository products;

    public CatalogDemoSeeder(
            CategoryRepository categories, FranchiseRepository franchises, ProductRepository products) {
        this.categories = categories;
        this.franchises = franchises;
        this.products = products;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (categories.count() > 0 || franchises.count() > 0 || products.count() > 0) {
            return;
        }
        Map<String, Category> categoryBySlug = seedCategories();
        Map<String, Franchise> franchiseBySlug = seedFranchises();
        CatalogDemoData.PRODUCTS.stream()
                .sorted((left, right) -> Boolean.compare(left.isNew(), right.isNew()))
                .forEach(item -> products.saveAndFlush(product(
                        item, categoryBySlug.get(item.category()), franchiseBySlug.get(item.franchise()))));
    }

    private Map<String, Category> seedCategories() {
        Map<String, Category> result = new HashMap<>();
        int sortOrder = 1;
        for (CatalogDemoData.Group group : CatalogDemoData.CATEGORIES) {
            Category category = new Category();
            category.setSlug(group.slug());
            category.setName(group.name());
            category.setAccent(group.accent());
            category.setSortOrder(sortOrder++);
            result.put(group.slug(), categories.save(category));
        }
        return result;
    }

    private Map<String, Franchise> seedFranchises() {
        Map<String, Franchise> result = new HashMap<>();
        int sortOrder = 1;
        for (CatalogDemoData.Group group : CatalogDemoData.FRANCHISES) {
            Franchise franchise = new Franchise();
            franchise.setSlug(group.slug());
            franchise.setName(group.name());
            franchise.setAccent(group.accent());
            franchise.setSortOrder(sortOrder++);
            result.put(group.slug(), franchises.save(franchise));
        }
        return result;
    }

    private static Product product(CatalogDemoData.Item item, Category category, Franchise franchise) {
        Product product = new Product();
        product.setSlug(item.slug());
        product.setCategory(category);
        product.setFranchise(franchise);
        product.setName(item.name());
        product.setDescription(item.description());
        product.setStatus(ProductStatus.ACTIVE);
        product.setNewArrival(item.isNew());
        product.setPopularity(item.popularity());
        product.setRating(new BigDecimal(item.rating()));
        product.setRatingCount(item.ratingCount());
        product.getImages().add("/demo/products/" + item.slug() + ".webp");
        product.getAttributes().addAll(item.attributes());
        item.stock().forEach(stock -> product.addVariant(variant(item, stock)));
        return product;
    }

    private static ProductVariant variant(CatalogDemoData.Item item, CatalogDemoData.Stock stock) {
        ProductVariant variant = new ProductVariant();
        String suffix = stock.size().isEmpty() ? "" : "-" + stock.size();
        variant.setSku("KZ-" + item.slug().toUpperCase(Locale.ROOT) + suffix);
        variant.setName(LocalizedText.same(stock.size()));
        variant.setPrice(Money.of(item.price()));
        variant.setCompareAtPrice(item.compareAtPrice() == null ? null : Money.of(item.compareAtPrice()));
        variant.setStock(stock.quantity());
        return variant;
    }
}
