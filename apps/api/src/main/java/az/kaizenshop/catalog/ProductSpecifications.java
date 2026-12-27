package az.kaizenshop.catalog;

import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.data.jpa.domain.Specification;

public final class ProductSpecifications {

    private static final char ESCAPE = '\\';
    private static final int MAX_TOKENS = 8;
    private static final String ACCENTED = "\u0131\u0259\u00f6\u00fc\u015f\u00e7\u011f";
    private static final String PLAIN = "ieouscg";

    private ProductSpecifications() {
    }

    public static Specification<Product> matching(ProductFilter filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filter.status() != null) {
                predicates.add(cb.equal(root.get("status"), filter.status()));
            }
            if (filter.categoryIds() != null) {
                predicates.add(root.get("category").get("id").in(filter.categoryIds()));
            }
            if (filter.franchiseId() != null) {
                predicates.add(cb.equal(root.get("franchise").get("id"), filter.franchiseId()));
            }
            if (filter.minPrice() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), filter.minPrice()));
            }
            if (filter.maxPrice() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), filter.maxPrice()));
            }
            if (Boolean.TRUE.equals(filter.inStock())) {
                predicates.add(hasStock(root, query, cb));
            }
            if (Boolean.TRUE.equals(filter.isNew())) {
                predicates.add(cb.isTrue(root.get("newArrival")));
            }
            if (filter.ids() != null) {
                predicates.add(root.get("id").in(filter.ids()));
            }
            if (filter.query() != null && !filter.query().isBlank()) {
                predicates.addAll(matchingText(filter.query(), root, query, cb));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    public static Specification<Product> soldBy(UUID sellerId) {
        return (root, query, cb) -> cb.equal(root.get("sellerId"), sellerId);
    }

    public static Specification<Product> stocked(StockStatus status) {
        return (root, query, cb) -> {
            Expression<Long> total = totalStock(root, query, cb);
            return switch (status) {
                case OUT_OF_STOCK -> cb.lessThanOrEqualTo(total, 0L);
                case LOW_STOCK -> cb.between(total, 1L, (long) StockStatus.LOW_STOCK_LIMIT);
                case IN_STOCK -> cb.greaterThan(total, (long) StockStatus.LOW_STOCK_LIMIT);
            };
        };
    }

    public static Expression<Long> totalStock(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
        Subquery<Long> total = query.subquery(Long.class);
        Root<ProductVariant> variant = total.from(ProductVariant.class);
        return total.select(cb.coalesce(cb.sumAsLong(variant.get("stock")), 0L))
                .where(cb.equal(variant.get("product"), root), cb.isTrue(variant.get("active")));
    }

    public static Specification<Product> suggestedFor(String text) {
        return (root, query, cb) -> {
            Join<Product, Franchise> franchise = root.join("franchise", JoinType.LEFT);
            Join<Product, Category> category = root.join("category", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), ProductStatus.ACTIVE));
            for (String token : tokens(text)) {
                String pattern = "%" + escape(token) + "%";
                List<Predicate> alternatives = new ArrayList<>();
                for (String language : LocalizedText.LANGUAGES) {
                    alternatives.add(like(cb, root.get("name").get(language), pattern));
                    alternatives.add(like(cb, franchise.get("name").get(language), pattern));
                    alternatives.add(like(cb, category.get("name").get(language), pattern));
                }
                alternatives.add(hasSku(pattern, root, query, cb));
                predicates.add(cb.or(alternatives.toArray(Predicate[]::new)));
            }
            String start = escape(fold(text)) + "%";
            Predicate startsWithText = cb.or(LocalizedText.LANGUAGES.stream()
                    .map(language -> like(cb, root.get("name").get(language), start))
                    .toArray(Predicate[]::new));
            query.orderBy(
                    cb.asc(cb.<Integer>selectCase().when(startsWithText, 0).otherwise(1)),
                    cb.desc(root.get("popularity")),
                    cb.desc(root.get("createdAt")),
                    cb.asc(root.get("id")));

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    public static Specification<Product> named(Collection<String> words) {
        return (root, query, cb) -> {
            Join<Product, Franchise> franchise = root.join("franchise", JoinType.LEFT);
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), ProductStatus.ACTIVE));
            for (String word : words) {
                String pattern = "%" + escape(fold(word)) + "%";
                List<Predicate> names = new ArrayList<>();
                for (String language : LocalizedText.LANGUAGES) {
                    names.add(like(cb, root.get("name").get(language), pattern));
                    names.add(like(cb, root.get("category").get("name").get(language), pattern));
                    names.add(like(cb, franchise.get("name").get(language), pattern));
                }
                predicates.add(cb.or(names.toArray(Predicate[]::new)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    static boolean mentions(LocalizedText name, String text) {
        return LocalizedText.LANGUAGES.stream()
                .map(name::resolve)
                .map(ProductSpecifications::fold)
                .anyMatch(folded -> tokens(text).stream().allMatch(folded::contains));
    }

    private static List<String> tokens(String text) {
        return Arrays.stream(fold(text).split("\\s+"))
                .filter(token -> !token.isEmpty())
                .limit(MAX_TOKENS)
                .toList();
    }

    public static Expression<String> folded(CriteriaBuilder cb, Expression<String> column) {
        return cb.function("translate", String.class, cb.lower(column), cb.literal(ACCENTED), cb.literal(PLAIN));
    }

    private static Predicate hasStock(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
        Subquery<Integer> subquery = query.subquery(Integer.class);
        Root<ProductVariant> variant = subquery.from(ProductVariant.class);
        subquery.select(cb.literal(1))
                .where(
                        cb.equal(variant.get("product"), root),
                        cb.isTrue(variant.get("active")),
                        cb.greaterThan(variant.get("stock"), 0));
        return cb.exists(subquery);
    }

    private static List<Predicate> matchingText(
            String text, Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
        Join<Product, Franchise> franchise = root.join("franchise", JoinType.LEFT);
        List<Predicate> predicates = new ArrayList<>();
        for (String token : tokens(text)) {
            String pattern = "%" + escape(token) + "%";
            List<Predicate> alternatives = new ArrayList<>();
            for (String language : LocalizedText.LANGUAGES) {
                alternatives.add(like(cb, root.get("name").get(language), pattern));
                alternatives.add(like(cb, root.get("description").get(language), pattern));
                alternatives.add(like(cb, franchise.get("name").get(language), pattern));
            }
            alternatives.add(hasSku(pattern, root, query, cb));
            predicates.add(cb.or(alternatives.toArray(Predicate[]::new)));
        }
        return predicates;
    }

    private static Predicate hasSku(String pattern, Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
        Subquery<Integer> subquery = query.subquery(Integer.class);
        Root<ProductVariant> variant = subquery.from(ProductVariant.class);
        Path<String> sku = variant.get("sku");
        subquery.select(cb.literal(1))
                .where(cb.equal(variant.get("product"), root), like(cb, sku, pattern));
        return cb.exists(subquery);
    }

    private static Predicate like(CriteriaBuilder cb, Expression<String> column, String pattern) {
        return cb.like(folded(cb, column), pattern, ESCAPE);
    }

    private static String fold(String text) {
        String folded = text.trim().replace('\u0130', 'i').toLowerCase(Locale.ROOT);
        for (int i = 0; i < ACCENTED.length(); i++) {
            folded = folded.replace(ACCENTED.charAt(i), PLAIN.charAt(i));
        }
        return folded;
    }

    private static String escape(String token) {
        return token.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
