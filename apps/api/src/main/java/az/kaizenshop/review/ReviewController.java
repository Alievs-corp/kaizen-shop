package az.kaizenshop.review;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.review.ReviewDtos.OwnReview;
import az.kaizenshop.review.ReviewDtos.PhotoResponse;
import az.kaizenshop.review.ReviewDtos.ReviewRequest;
import az.kaizenshop.review.ReviewDtos.ReviewResponse;
import az.kaizenshop.review.ReviewDtos.StoreRating;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class ReviewController {

    private final ReviewService service;
    private final ReviewPhotos photos;

    public ReviewController(ReviewService service, ReviewPhotos photos) {
        this.service = service;
        this.photos = photos;
    }

    @GetMapping("/products/{slug}/reviews")
    public ApiResponse<PageResponse<ReviewResponse>> ofProduct(
            @PathVariable String slug,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.ofProduct(slug, sort, page, size));
    }

    @PostMapping("/products/{slug}/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<OwnReview> reviewProduct(@PathVariable String slug, @Valid @RequestBody ReviewRequest request) {
        return ApiResponse.ok(service.reviewProduct(CurrentUser.id(), slug, request));
    }

    @GetMapping("/reviews/store")
    public ApiResponse<PageResponse<ReviewResponse>> ofStore(
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.ofStore(sort, page, size));
    }

    @GetMapping("/reviews/store/rating")
    public ApiResponse<StoreRating> storeRating() {
        return ApiResponse.ok(service.storeRating());
    }

    @PostMapping("/reviews/store")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<OwnReview> reviewStore(@Valid @RequestBody ReviewRequest request) {
        return ApiResponse.ok(service.reviewStore(CurrentUser.id(), request));
    }

    @GetMapping("/reviews/mine")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PageResponse<OwnReview>> mine(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.mine(CurrentUser.id(), page, size));
    }

    @PutMapping("/reviews/{id}")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<OwnReview> update(@PathVariable UUID id, @Valid @RequestBody ReviewRequest request) {
        return ApiResponse.ok(service.update(CurrentUser.id(), id, request));
    }

    @DeleteMapping("/reviews/{id}")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.delete(CurrentUser.id(), id);
        return ApiResponse.ok("Deleted", null);
    }

    @PostMapping(path = "/reviews/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PhotoResponse> uploadPhoto(@RequestParam MultipartFile file) {
        return ApiResponse.ok(photos.upload(CurrentUser.id(), file));
    }
}
