package az.kaizenshop.wishlist;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public record FavouriteMergeRequest(
        @NotNull @Size(max = FavouriteService.MAX_FAVOURITES) List<@NotNull UUID> productIds) {
}
