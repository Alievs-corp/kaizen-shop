package az.kaizenshop.review;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.RateLimiter;
import az.kaizenshop.media.MediaService;
import az.kaizenshop.media.UploadedImage;
import az.kaizenshop.review.ReviewDtos.PhotoResponse;
import java.time.Duration;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

@Component
public class ReviewPhotos {

    static final int MAX_UPLOADS_PER_DAY = 20;
    private static final Duration DAY = Duration.ofDays(1);

    private final ReviewPhotoRepository photos;
    private final MediaService media;
    private final RateLimiter rateLimiter;

    public ReviewPhotos(ReviewPhotoRepository photos, MediaService media, RateLimiter rateLimiter) {
        this.photos = photos;
        this.media = media;
        this.rateLimiter = rateLimiter;
    }

    public PhotoResponse upload(UUID userId, MultipartFile file) {
        rateLimiter.check("review-photo:" + userId, MAX_UPLOADS_PER_DAY, DAY);
        UploadedImage image = media.uploadImage(file);
        ReviewPhoto photo = new ReviewPhoto();
        photo.setUserId(userId);
        photo.setUrl(image.url());
        return PhotoResponse.from(photos.save(photo));
    }

    void attach(Review review, List<UUID> wanted) {
        List<ReviewPhoto> removed = of(review).stream()
                .filter(photo -> !wanted.contains(photo.getId()))
                .toList();
        photos.deleteAll(removed);
        Map<UUID, ReviewPhoto> found = photos.findAllById(wanted).stream()
                .filter(photo -> photo.getUserId().equals(review.getUserId()))
                .filter(photo -> photo.getReviewId() == null || photo.getReviewId().equals(review.getId()))
                .collect(Collectors.toMap(ReviewPhoto::getId, Function.identity()));
        if (found.size() != wanted.size()) {
            throw ApiException.invalid("photoIds", "Photo not found");
        }
        for (int position = 0; position < wanted.size(); position++) {
            ReviewPhoto photo = found.get(wanted.get(position));
            photo.setReviewId(review.getId());
            photo.setPosition(position);
        }
        photos.flush();
    }

    List<ReviewPhoto> of(Review review) {
        return photos.findByReviewIdInOrderByPositionAsc(Set.of(review.getId()));
    }

    Map<UUID, List<ReviewPhoto>> byReview(Collection<Review> reviews) {
        if (reviews.isEmpty()) {
            return Map.of();
        }
        return photos.findByReviewIdInOrderByPositionAsc(reviews.stream().map(Review::getId).toList()).stream()
                .collect(Collectors.groupingBy(ReviewPhoto::getReviewId));
    }
}
