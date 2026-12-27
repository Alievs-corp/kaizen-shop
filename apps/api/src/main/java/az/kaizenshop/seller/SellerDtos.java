package az.kaizenshop.seller;

import az.kaizenshop.user.UserContact;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class SellerDtos {

    private SellerDtos() {
    }

    public record SellerCreate(@NotBlank @Size(max = 30) String phone, @NotBlank @Size(max = 160) String name) {
    }

    public record SellerUpdate(@NotBlank @Size(max = 160) String name, @NotNull Boolean active) {
    }

    public record AdminSeller(
            UUID id,
            String name,
            String slug,
            boolean active,
            UserContact owner,
            long productCount,
            Instant createdAt,
            Instant updatedAt) {

        static AdminSeller from(Seller seller, UserContact owner) {
            return new AdminSeller(
                    seller.getId(),
                    seller.getName(),
                    seller.getSlug(),
                    seller.isActive(),
                    owner,
                    seller.getProductCount(),
                    seller.getCreatedAt(),
                    seller.getUpdatedAt());
        }
    }

    public record SellerProfile(UUID id, String name, String slug) {

        static SellerProfile from(Seller seller) {
            return new SellerProfile(seller.getId(), seller.getName(), seller.getSlug());
        }
    }
}
