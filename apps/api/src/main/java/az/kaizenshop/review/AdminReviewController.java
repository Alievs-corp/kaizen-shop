package az.kaizenshop.review;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.review.ReviewDtos.AdminReview;
import az.kaizenshop.review.ReviewDtos.ReplyRequest;
import az.kaizenshop.review.ReviewDtos.ReviewStatusChange;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/reviews")
@PreAuthorize("hasAnyRole('STAFF','ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminReviewController {

    private final AdminReviewService service;

    public AdminReviewController(AdminReviewService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<AdminReview>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ReviewStatus status,
            @RequestParam(required = false) ReviewTarget target,
            @RequestParam(required = false) Integer rating,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.list(q, status, target, rating, sort, page, size));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<AdminReview> changeStatus(
            @PathVariable UUID id, @Valid @RequestBody ReviewStatusChange change) {
        return ApiResponse.ok(service.changeStatus(id, change));
    }

    @PutMapping("/{id}/reply")
    public ApiResponse<AdminReview> reply(@PathVariable UUID id, @Valid @RequestBody ReplyRequest request) {
        return ApiResponse.ok(service.reply(id, request.text()));
    }

    @DeleteMapping("/{id}/reply")
    public ApiResponse<AdminReview> removeReply(@PathVariable UUID id) {
        return ApiResponse.ok(service.reply(id, null));
    }
}
