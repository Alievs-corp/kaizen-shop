package az.kaizenshop.catalog.admin;

import az.kaizenshop.catalog.ProductStatus;
import jakarta.validation.constraints.NotNull;

public record AdminProductStatusRequest(@NotNull ProductStatus status) {
}
