package az.kaizenshop.catalog;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public final class CategoryTree {

    private final List<Category> categories;

    public CategoryTree(List<Category> categories) {
        this.categories = categories;
    }

    public List<Category> visible() {
        return categories.stream().filter(CategoryTree::isVisible).toList();
    }

    public Set<UUID> withDescendants(UUID rootId) {
        Set<UUID> ids = new HashSet<>();
        ids.add(rootId);
        boolean grew = true;
        while (grew) {
            grew = false;
            for (Category category : categories) {
                if (category.getParent() != null
                        && ids.contains(category.getParent().getId())
                        && ids.add(category.getId())) {
                    grew = true;
                }
            }
        }
        return ids;
    }

    public Set<UUID> withAncestors(Category category) {
        Set<UUID> ids = new HashSet<>();
        Category current = category;
        while (current != null && ids.add(current.getId())) {
            current = current.getParent();
        }
        return ids;
    }

    public long total(UUID rootId, Map<UUID, Long> directCounts) {
        return withDescendants(rootId).stream()
                .mapToLong(id -> directCounts.getOrDefault(id, 0L))
                .sum();
    }

    private static boolean isVisible(Category category) {
        Set<UUID> seen = new HashSet<>();
        Category current = category;
        while (current != null && seen.add(current.getId())) {
            if (!current.isActive()) {
                return false;
            }
            current = current.getParent();
        }
        return true;
    }
}
