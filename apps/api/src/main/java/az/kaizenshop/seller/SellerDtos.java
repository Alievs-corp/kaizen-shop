package az.kaizenshop.seller;

import az.kaizenshop.common.Money;
import az.kaizenshop.user.UserContact;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class SellerDtos {

    private SellerDtos() {
    }

    public record SellerCreate(
            @NotBlank @Size(max = 30) String phone,
            @NotBlank @Size(max = 160) String name,
            @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal commissionPercent) {
    }

    public record SellerUpdate(
            @NotBlank @Size(max = 160) String name,
            @NotNull Boolean active,
            @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal commissionPercent) {
    }

    public record AdminSeller(
            UUID id,
            String name,
            String slug,
            boolean active,
            UserContact owner,
            long productCount,
            BigDecimal commissionPercent,
            BigDecimal available,
            Instant createdAt,
            Instant updatedAt) {

        static AdminSeller from(Seller seller, UserContact owner, BigDecimal available) {
            return new AdminSeller(
                    seller.getId(),
                    seller.getName(),
                    seller.getSlug(),
                    seller.isActive(),
                    owner,
                    seller.getProductCount(),
                    Money.nullable(seller.getCommissionPercent()),
                    available,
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
