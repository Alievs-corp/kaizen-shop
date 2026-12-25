package az.kaizenshop.wishlist;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.AuthenticatedUser;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.wishlist.WishlistDtos.NewProductRequest;
import az.kaizenshop.wishlist.WishlistDtos.ProductRequestResponse;
import az.kaizenshop.wishlist.WishlistDtos.VoteResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/wishlist/requests")
public class ProductRequestController {

    private final ProductRequestService service;

    public ProductRequestController(ProductRequestService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<ProductRequestResponse>> popular(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.popular(CurrentUser.find().map(AuthenticatedUser::id), q, sort, page, size));
    }

    @GetMapping("/mine")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PageResponse<ProductRequestResponse>> mine(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.mine(CurrentUser.id(), page, size));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<ProductRequestResponse> create(@Valid @RequestBody NewProductRequest request) {
        return ApiResponse.ok(service.create(CurrentUser.id(), request));
    }

    @PutMapping("/{id}/vote")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<VoteResponse> vote(@PathVariable UUID id) {
        return ApiResponse.ok(service.vote(CurrentUser.id(), id, true));
    }

    @DeleteMapping("/{id}/vote")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<VoteResponse> removeVote(@PathVariable UUID id) {
        return ApiResponse.ok(service.vote(CurrentUser.id(), id, false));
    }
}
