package az.kaizenshop.wishlist;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.wishlist.WishlistDtos.AdminProductRequestRow;
import az.kaizenshop.wishlist.WishlistDtos.ProductRequestStatusChange;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/product-requests")
@PreAuthorize("hasAnyRole('STAFF','ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminProductRequestController {

    private final AdminProductRequestService service;

    public AdminProductRequestController(AdminProductRequestService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<AdminProductRequestRow>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ProductRequestStatus status,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.list(q, status, sort, page, size));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<AdminProductRequestRow> changeStatus(
            @PathVariable UUID id, @Valid @RequestBody ProductRequestStatusChange change) {
        return ApiResponse.ok(service.changeStatus(id, change));
    }
}
