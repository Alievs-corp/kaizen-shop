package az.kaizenshop.review;

import az.kaizenshop.catalog.ProductRatings;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class ReviewRatings {

    private final ReviewRepository reviews;
    private final ProductRatings products;

    public ReviewRatings(ReviewRepository reviews, ProductRatings products) {
        this.reviews = reviews;
        this.products = products;
    }

    void refresh(UUID productId) {
        if (productId == null) {
            return;
        }
        reviews.flush();
        products.lock(productId);
        ReviewScore score = reviews.score(Review.targetKey(productId), ReviewStatus.APPROVED);
        products.replace(productId, score.average(), Math.toIntExact(score.count()));
    }
}
