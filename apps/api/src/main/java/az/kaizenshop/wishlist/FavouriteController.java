package az.kaizenshop.wishlist;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.security.CurrentUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/favourites")
public class FavouriteController {

    private final FavouriteService favourites;

    public FavouriteController(FavouriteService favourites) {
        this.favourites = favourites;
    }

    @GetMapping
    public ApiResponse<List<UUID>> list() {
        return ApiResponse.ok(favourites.list(CurrentUser.id()));
    }

    @PutMapping("/{productId}")
    public ApiResponse<List<UUID>> add(@PathVariable UUID productId) {
        return ApiResponse.ok(favourites.add(CurrentUser.id(), productId));
    }

    @DeleteMapping("/{productId}")
    public ApiResponse<List<UUID>> remove(@PathVariable UUID productId) {
        return ApiResponse.ok(favourites.remove(CurrentUser.id(), productId));
    }

    @PostMapping("/merge")
    public ApiResponse<List<UUID>> merge(@Valid @RequestBody FavouriteMergeRequest request) {
        return ApiResponse.ok(favourites.merge(CurrentUser.id(), request.productIds()));
    }
}
