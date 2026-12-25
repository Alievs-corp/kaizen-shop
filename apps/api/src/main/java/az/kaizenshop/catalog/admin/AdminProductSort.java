package az.kaizenshop.catalog.admin;

import az.kaizenshop.catalog.Franchise;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductSpecifications;
import az.kaizenshop.catalog.ProductVariant;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.Locale;
import java.util.Map;
import org.springframework.data.jpa.domain.Specification;

public record AdminProductSort(Field field, boolean descending) {

    public static final AdminProductSort NEWEST = new AdminProductSort(Field.CREATED, true);

    private static final Map<String, Field> FIELDS = Map.of(
            "name", Field.NAME,
            "category", Field.CATEGORY,
            "franchise", Field.FRANCHISE,
            "price", Field.PRICE,
            "stock", Field.STOCK,
            "status", Field.STATUS,
            "updated", Field.UPDATED);

    public static AdminProductSort parse(String value) {
        if (value == null) {
            return NEWEST;
        }
        String text = value.trim().toLowerCase(Locale.ROOT);
        int separator = text.lastIndexOf('_');
        if (separator < 0) {
            return NEWEST;
        }
        Field field = FIELDS.get(text.substring(0, separator));
        String direction = text.substring(separator + 1);
        if (field == null || !(direction.equals("asc") || direction.equals("desc"))) {
            return NEWEST;
        }
        return new AdminProductSort(field, direction.equals("desc"));
    }

    public Specification<Product> ordering() {
        return (root, query, cb) -> {
            if (Product.class.equals(query.getResultType())) {
                Expression<?> key = field.key(root, query, cb);
                query.orderBy(
                        descending ? cb.desc(key) : cb.asc(key),
                        cb.desc(root.get("createdAt")),
                        cb.asc(root.get("id")));
            }
            return cb.conjunction();
        };
    }

    public enum Field {
        CREATED {
            @Override
            Expression<?> key(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                return root.get("createdAt");
            }
        },
        NAME {
            @Override
            Expression<?> key(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                return ProductSpecifications.folded(cb, root.get("name").get("az"));
            }
        },
        CATEGORY {
            @Override
            Expression<?> key(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                return ProductSpecifications.folded(cb, root.get("category").get("name").get("az"));
            }
        },
        FRANCHISE {
            @Override
            Expression<?> key(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                Join<Product, Franchise> franchise = root.join("franchise", JoinType.LEFT);
                return cb.coalesce(ProductSpecifications.folded(cb, franchise.get("name").get("az")), "");
            }
        },
        PRICE {
            @Override
            Expression<?> key(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                return root.get("price");
            }
        },
        STOCK {
            @Override
            Expression<?> key(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                Subquery<Long> total = query.subquery(Long.class);
                Root<ProductVariant> variant = total.from(ProductVariant.class);
                total.select(cb.coalesce(cb.sumAsLong(variant.get("stock")), 0L))
                        .where(cb.equal(variant.get("product"), root), cb.isTrue(variant.get("active")));
                return total;
            }
        },
        STATUS {
            @Override
            Expression<?> key(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                return root.get("status");
            }
        },
        UPDATED {
            @Override
            Expression<?> key(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb) {
                return root.get("updatedAt");
            }
        };

        abstract Expression<?> key(Root<Product> root, CriteriaQuery<?> query, CriteriaBuilder cb);
    }
}
