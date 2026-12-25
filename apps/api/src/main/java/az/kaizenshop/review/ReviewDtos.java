package az.kaizenshop.review;

import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ReviewDtos {

    private ReviewDtos() {
    }

    public record ReviewRequest(
            @NotNull @Min(1) @Max(5) Integer rating,
            @Size(max = 2000) String text,
            @Size(max = 5) List<@NotNull UUID> photoIds) {

        String cleanText() {
            return text == null ? "" : text.strip();
        }

        List<UUID> photos() {
            return photoIds == null ? List.of() : photoIds.stream().distinct().toList();
        }
    }

    public record PhotoResponse(UUID id, String url) {

        static PhotoResponse from(ReviewPhoto photo) {
            return new PhotoResponse(photo.getId(), photo.getUrl());
        }
    }

    public record Reply(String text, Instant createdAt) {

        static Reply from(Review review) {
            return review.getReplyText() == null ? null : new Reply(review.getReplyText(), review.getRepliedAt());
        }
    }

    public record ReviewResponse(
            UUID id,
            String authorName,
            int rating,
            String text,
            List<String> photos,
            boolean verifiedPurchase,
            Reply reply,
            Instant createdAt) {
    }

    public record OwnReview(
            UUID id,
            ProductRef product,
            int rating,
            String text,
            List<PhotoResponse> photos,
            boolean verifiedPurchase,
            ReviewStatus status,
            Reply reply,
            Instant createdAt) {
    }

    public record StoreRating(double rating, long ratingCount) {
    }

    public record AdminReview(
            UUID id,
            ReviewTarget target,
            ProductRef product,
            String authorName,
            int rating,
            String text,
            List<String> photos,
            boolean verifiedPurchase,
            ReviewStatus status,
            int revision,
            Reply reply,
            Instant createdAt,
            Instant updatedAt) {
    }

    public record ReviewStatusChange(@NotNull ReviewStatus status, @NotNull Integer revision) {
    }

    public record ReplyRequest(@NotBlank @Size(max = 2000) String text) {
    }
}
