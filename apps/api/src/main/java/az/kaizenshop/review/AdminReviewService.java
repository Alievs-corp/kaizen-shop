package az.kaizenshop.review;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.catalog.ProductSpecifications;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.review.ReviewDtos.AdminReview;
import az.kaizenshop.review.ReviewDtos.Reply;
import az.kaizenshop.review.ReviewDtos.ReviewStatusChange;
import az.kaizenshop.user.UserService;
import jakarta.persistence.criteria.Predicate;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminReviewService {

    private static final String ENTITY = "Review";
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"));
    private static final Map<String, String> COLUMNS =
            Map.of("created", "createdAt", "rating", "rating", "status", "status");

    private final ReviewRepository reviews;
    private final ReviewPhotos photos;
    private final ReviewRatings ratings;
    private final CatalogService catalog;
    private final UserService users;
    private final AuditService audit;
    private final Clock clock;

    public AdminReviewService(
            ReviewRepository reviews,
            ReviewPhotos photos,
            ReviewRatings ratings,
            CatalogService catalog,
            UserService users,
            AuditService audit,
            Clock clock) {
        this.reviews = reviews;
        this.photos = photos;
        this.ratings = ratings;
        this.catalog = catalog;
        this.users = users;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminReview> list(
            String query,
            ReviewStatus status,
            ReviewTarget target,
            Integer rating,
            String sort,
            Integer page,
            Integer size) {
        Page<Review> found = reviews.findAll(
                matching(query, status, target, rating),
                PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, NEWEST)));
        Map<UUID, List<ReviewPhoto>> pictures = photos.byReview(found.getContent());
        Map<UUID, String> names = users.namesOf(found.stream().map(Review::getUserId).collect(Collectors.toSet()));
        Map<UUID, ProductRef> products = catalog.productRefs(ReviewService.productIds(found));
        return PageResponse.of(found, review -> row(
                review,
                review.getProductId() == null ? null : products.get(review.getProductId()),
                names.get(review.getUserId()),
                pictures.getOrDefault(review.getId(), List.of())));
    }

    @Transactional
    public AdminReview changeStatus(UUID id, ReviewStatusChange change) {
        Review review = lock(id);
        if (change.status() == ReviewStatus.PENDING) {
            throw ApiException.invalid("status", "A review cannot return to the queue");
        }
        if (review.getRevision() != change.revision()) {
            throw ApiException.conflict("The author changed this review, read it again");
        }
        AdminReview before = row(review);
        review.setStatus(change.status());
        ratings.refresh(review.getProductId());
        reviews.flush();
        AdminReview after = row(review);
        audit.record("REVIEW_STATUS", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public AdminReview reply(UUID id, String text) {
        Review review = lock(id);
        AdminReview before = row(review);
        review.setReplyText(text == null ? null : text.strip());
        review.setRepliedAt(text == null ? null : Instant.now(clock));
        reviews.flush();
        AdminReview after = row(review);
        audit.record("REVIEW_REPLY", ENTITY, id, before, after);
        return after;
    }

    private Review lock(UUID id) {
        return reviews.lockById(id).orElseThrow(() -> ApiException.notFound("Review not found"));
    }

    private AdminReview row(Review review) {
        UUID productId = review.getProductId();
        return row(
                review,
                productId == null ? null : catalog.productRefs(Set.of(productId)).get(productId),
                users.namesOf(Set.of(review.getUserId())).get(review.getUserId()),
                photos.of(review));
    }

    private static AdminReview row(Review review, ProductRef product, String authorName, List<ReviewPhoto> pictures) {
        return new AdminReview(
                review.getId(),
                review.getProductId() == null ? ReviewTarget.STORE : ReviewTarget.PRODUCT,
                product,
                authorName,
                review.getRating(),
                review.getText(),
                pictures.stream().map(ReviewPhoto::getUrl).toList(),
                review.isVerifiedPurchase(),
                review.getStatus(),
                review.getRevision(),
                Reply.from(review),
                review.getCreatedAt(),
                review.getUpdatedAt());
    }

    private static Specification<Review> matching(
            String query, ReviewStatus status, ReviewTarget target, Integer rating) {
        return (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (target != null) {
                predicates.add(target == ReviewTarget.STORE
                        ? cb.isNull(root.get("productId"))
                        : cb.isNotNull(root.get("productId")));
            }
            if (rating != null) {
                predicates.add(cb.equal(root.get("rating"), rating));
            }
            if (query != null && !query.isBlank()) {
                predicates.add(cb.like(
                        ProductSpecifications.folded(cb, root.get("text")), SearchText.contains(query)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
