package az.kaizenshop.catalog.admin;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.CategoryRepository;
import az.kaizenshop.catalog.CategoryTree;
import az.kaizenshop.catalog.ProductFilter;
import az.kaizenshop.catalog.ProductRepository;
import az.kaizenshop.catalog.ProductSort;
import az.kaizenshop.catalog.ProductSpecifications;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.catalog.admin.AdminCatalogDtos.AdminProductRow;
import az.kaizenshop.common.PageResponse;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminProductService {

    private final CategoryRepository categories;
    private final ProductRepository products;

    public AdminProductService(CategoryRepository categories, ProductRepository products) {
        this.categories = categories;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminProductRow> list(
            String query, String categorySlug, ProductStatus status, Integer page, Integer size) {
        Set<UUID> categoryIds = null;
        if (categorySlug != null && !categorySlug.isBlank()) {
            Category category = categories.findBySlug(categorySlug).orElse(null);
            if (category == null) {
                return PageResponse.empty(page, size);
            }
            categoryIds = new CategoryTree(categories.findAll()).withDescendants(category.getId());
        }
        ProductFilter filter =
                new ProductFilter(query, categoryIds, null, null, null, null, null, status);
        PageRequest pageable = PageResponse.request(page, size, ProductSort.NEWEST.sort());
        return PageResponse.of(
                products.findAll(ProductSpecifications.matching(filter), pageable), AdminProductRow::from);
    }
}
