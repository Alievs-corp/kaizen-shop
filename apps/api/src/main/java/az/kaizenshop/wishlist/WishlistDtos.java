package az.kaizenshop.wishlist;

import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class WishlistDtos {

    private WishlistDtos() {
    }

    public record NewProductRequest(@NotBlank @Size(max = 160) String name, @Size(max = 500) String link) {
    }

    public record ProductRequestResponse(
            UUID id,
            String name,
            String link,
            ProductRequestStatus status,
            int voteCount,
            boolean voted,
            ProductRef product,
            Instant createdAt) {

        static ProductRequestResponse from(ProductRequest request, boolean voted, ProductRef product) {
            return new ProductRequestResponse(
                    request.getId(),
                    request.getName(),
                    request.getLink(),
                    request.getStatus(),
                    request.getVoteCount(),
                    voted,
                    product,
                    request.getCreatedAt());
        }
    }

    public record VoteResponse(boolean voted, int voteCount) {
    }

    public record ProductRequestStatusChange(@NotNull ProductRequestStatus status, UUID productId) {
    }

    public record AdminProductRequestRow(
            UUID id,
            String name,
            String link,
            ProductRequestStatus status,
            int voteCount,
            String authorName,
            ProductRef product,
            Instant createdAt) {

        static AdminProductRequestRow from(ProductRequest request, String authorName, ProductRef product) {
            return new AdminProductRequestRow(
                    request.getId(),
                    request.getName(),
                    request.getLink(),
                    request.getStatus(),
                    request.getVoteCount(),
                    authorName,
                    product,
                    request.getCreatedAt());
        }
    }
}
