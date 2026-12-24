package az.kaizenshop.catalog.admin;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.catalog.Accents;
import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.CategoryRepository;
import az.kaizenshop.catalog.IdCount;
import az.kaizenshop.catalog.ProductRepository;
import az.kaizenshop.catalog.admin.AdminCatalogDtos.AdminCategory;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Slugs;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminCategoryService {

    private static final String ENTITY = "Category";

    private final CategoryRepository categories;
    private final ProductRepository products;
    private final AuditService audit;

    public AdminCategoryService(CategoryRepository categories, ProductRepository products, AuditService audit) {
        this.categories = categories;
        this.products = products;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminCategory> list() {
        Map<UUID, Long> counts = IdCount.toMap(products.countByCategory());
        return categories.findAllByOrderBySortOrderAscSlugAsc().stream()
                .map(category -> AdminCategory.from(category, counts.getOrDefault(category.getId(), 0L)))
                .toList();
    }

    @Transactional
    public AdminCategory create(AdminCategoryRequest request) {
        Category category = new Category();
        apply(category, request);
        category.setSlug(hasText(request.slug())
                ? requireFreeSlug(Slugs.of(request.slug()), category.getId())
                : Slugs.unique(request.name().az(), categories::existsBySlug));
        AdminCategory after = AdminCategory.from(categories.saveAndFlush(category), 0);
        audit.record("CATEGORY_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminCategory update(UUID id, AdminCategoryRequest request) {
        Category category = find(id);
        AdminCategory before = view(category);
        String slug = hasText(request.slug())
                ? requireFreeSlug(Slugs.of(request.slug()), id)
                : Slugs.unique(request.name().az(), candidate -> takenByOther(candidate, id));
        apply(category, request);
        category.setSlug(slug);
        categories.flush();
        AdminCategory after = view(category);
        audit.record("CATEGORY_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        Category category = find(id);
        if (categories.existsByParentId(id)) {
            throw ApiException.conflict("Category has child categories");
        }
        if (products.existsByCategoryId(id)) {
            throw ApiException.conflict("Category has products");
        }
        AdminCategory before = AdminCategory.from(category, 0);
        categories.delete(category);
        categories.flush();
        audit.record("CATEGORY_DELETE", ENTITY, id, before, null);
    }

    private void apply(Category category, AdminCategoryRequest request) {
        category.setParent(resolveParent(category.getId(), request.parentId()));
        category.setName(request.name().toText());
        category.setImageUrl(hasText(request.imageUrl()) ? request.imageUrl().trim() : null);
        if (request.accent() != null) {
            category.setAccent(request.accent());
        } else if (category.getAccent() == null) {
            category.setAccent(Accents.DEFAULT);
        }
        if (request.sortOrder() != null) {
            category.setSortOrder(request.sortOrder());
        }
        if (request.active() != null) {
            category.setActive(request.active());
        }
    }

    private Category resolveParent(UUID id, UUID parentId) {
        if (parentId == null) {
            return null;
        }
        Category parent = categories.findById(parentId)
                .orElseThrow(() -> ApiException.badRequest("Parent category not found"));
        Set<UUID> seen = new HashSet<>();
        for (Category current = parent; current != null && seen.add(current.getId()); current = current.getParent()) {
            if (current.getId().equals(id)) {
                throw ApiException.badRequest("Category cannot be placed inside itself");
            }
        }
        return parent;
    }

    private String requireFreeSlug(String slug, UUID id) {
        if (takenByOther(slug, id)) {
            throw ApiException.conflict("Slug already in use");
        }
        return slug;
    }

    private boolean takenByOther(String slug, UUID id) {
        return categories.findBySlug(slug)
                .filter(other -> !other.getId().equals(id))
                .isPresent();
    }

    private AdminCategory view(Category category) {
        long count = IdCount.toMap(products.countByCategory()).getOrDefault(category.getId(), 0L);
        return AdminCategory.from(category, count);
    }

    private Category find(UUID id) {
        return categories.findById(id).orElseThrow(() -> ApiException.notFound("Category not found"));
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
