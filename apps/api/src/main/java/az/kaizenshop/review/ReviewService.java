package az.kaizenshop.review;

import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.RateLimiter;
import az.kaizenshop.review.ReviewDtos.OwnReview;
import az.kaizenshop.review.ReviewDtos.PhotoResponse;
import az.kaizenshop.review.ReviewDtos.Reply;
import az.kaizenshop.review.ReviewDtos.ReviewRequest;
import az.kaizenshop.review.ReviewDtos.ReviewResponse;
import az.kaizenshop.review.ReviewDtos.StoreRating;
import az.kaizenshop.user.UserService;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReviewService {

    static final int MAX_REVIEWS_PER_DAY = 10;
    private static final Duration DAY = Duration.ofDays(1);
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"));
    private static final Map<String, String> COLUMNS = Map.of("created", "createdAt", "rating", "rating");

    private final ReviewRepository reviews;
    private final ReviewPhotos photos;
    private final ReviewRatings ratings;
    private final PurchaseHistory purchases;
    private final CatalogService catalog;
    private final UserService users;
    private final RateLimiter rateLimiter;

    public ReviewService(
            ReviewRepository reviews,
            ReviewPhotos photos,
            ReviewRatings ratings,
            PurchaseHistory purchases,
            CatalogService catalog,
            UserService users,
            RateLimiter rateLimiter) {
        this.reviews = reviews;
        this.photos = photos;
        this.ratings = ratings;
        this.purchases = purchases;
        this.catalog = catalog;
        this.users = users;
        this.rateLimiter = rateLimiter;
    }

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> ofProduct(String slug, String sort, Integer page, Integer size) {
        return approved(catalog.activeProductId(slug), sort, page, size);
    }

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> ofStore(String sort, Integer page, Integer size) {
        return approved(null, sort, page, size);
    }

    @Transactional(readOnly = true)
    public StoreRating storeRating() {
        ReviewScore score = reviews.score(Review.targetKey(null), ReviewStatus.APPROVED);
        return new StoreRating(score.average().doubleValue(), score.count());
    }

    @Transactional(readOnly = true)
    public PageResponse<OwnReview> mine(UUID userId, Integer page, Integer size) {
        Page<Review> found = reviews.findByUserId(
                userId, PageResponse.request(page, size, ColumnSort.parse(null, COLUMNS, NEWEST)));
        Map<UUID, List<ReviewPhoto>> pictures = photos.byReview(found.getContent());
        Map<UUID, ProductRef> products = catalog.productRefs(productIds(found));
        return PageResponse.of(found, review -> own(
                review,
                review.getProductId() == null ? null : products.get(review.getProductId()),
                pictures.getOrDefault(review.getId(), List.of())));
    }

    @Transactional
    public OwnReview reviewProduct(UUID userId, String slug, ReviewRequest request) {
        return create(userId, catalog.activeProductId(slug), request);
    }

    @Transactional
    public OwnReview reviewStore(UUID userId, ReviewRequest request) {
        return create(userId, null, request);
    }

    @Transactional
    public OwnReview update(UUID userId, UUID id, ReviewRequest request) {
        Review review = ownReview(userId, id);
        boolean counted = review.getStatus() == ReviewStatus.APPROVED;
        review.setRevision(review.getRevision() + 1);
        review.setStatus(ReviewStatus.PENDING);
        review.setReplyText(null);
        review.setRepliedAt(null);
        apply(review, request);
        reviews.flush();
        photos.attach(review, request.photos());
        if (counted) {
            ratings.refresh(review.getProductId());
        }
        return own(review);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        Review review = ownReview(userId, id);
        photos.attach(review, List.of());
        reviews.delete(review);
        if (review.getStatus() == ReviewStatus.APPROVED) {
            ratings.refresh(review.getProductId());
        }
    }

    static Set<UUID> productIds(Page<Review> found) {
        return found.stream().map(Review::getProductId).filter(Objects::nonNull).collect(Collectors.toSet());
    }

    private OwnReview create(UUID userId, UUID productId, ReviewRequest request) {
        String targetKey = Review.targetKey(productId);
        if (reviews.existsByUserIdAndTargetKey(userId, targetKey)) {
            throw ApiException.conflict("You have already left a review");
        }
        rateLimiter.check("review:" + userId, MAX_REVIEWS_PER_DAY, DAY);
        Review review = new Review();
        review.setUserId(userId);
        review.setProductId(productId);
        review.setTargetKey(targetKey);
        apply(review, request);
        reviews.saveAndFlush(review);
        photos.attach(review, request.photos());
        return own(review);
    }

    private void apply(Review review, ReviewRequest request) {
        review.setRating(request.rating());
        review.setText(request.cleanText());
        review.setVerifiedPurchase(review.getProductId() == null
                ? purchases.hasBoughtAnything(review.getUserId())
                : purchases.hasBought(review.getUserId(), review.getProductId()));
    }

    private Review ownReview(UUID userId, UUID id) {
        return reviews.lockById(id)
                .filter(review -> review.getUserId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("Review not found"));
    }

    private PageResponse<ReviewResponse> approved(UUID productId, String sort, Integer page, Integer size) {
        Page<Review> found = reviews.findByTargetKeyAndStatus(
                Review.targetKey(productId),
                ReviewStatus.APPROVED,
                PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, NEWEST)));
        Map<UUID, List<ReviewPhoto>> pictures = photos.byReview(found.getContent());
        Map<UUID, String> names = users.namesOf(found.stream().map(Review::getUserId).collect(Collectors.toSet()));
        return PageResponse.of(found, review -> new ReviewResponse(
                review.getId(),
                publicName(names.get(review.getUserId())),
                review.getRating(),
                review.getText(),
                pictures.getOrDefault(review.getId(), List.of()).stream().map(ReviewPhoto::getUrl).toList(),
                review.isVerifiedPurchase(),
                Reply.from(review),
                review.getCreatedAt()));
    }

    private OwnReview own(Review review) {
        UUID productId = review.getProductId();
        ProductRef product = productId == null ? null : catalog.productRefs(Set.of(productId)).get(productId);
        return own(review, product, photos.of(review));
    }

    private static OwnReview own(Review review, ProductRef product, List<ReviewPhoto> pictures) {
        return new OwnReview(
                review.getId(),
                product,
                review.getRating(),
                review.getText(),
                pictures.stream().map(PhotoResponse::from).toList(),
                review.isVerifiedPurchase(),
                review.getStatus(),
                Reply.from(review),
                review.getCreatedAt());
    }

    static String publicName(String name) {
        if (name == null || name.isBlank()) {
            return null;
        }
        String[] words = name.strip().split("\\s+");
        if (words.length == 1) {
            return words[0];
        }
        String surname = words[words.length - 1];
        return words[0] + " " + surname.substring(0, surname.offsetByCodePoints(0, 1)) + ".";
    }
}
