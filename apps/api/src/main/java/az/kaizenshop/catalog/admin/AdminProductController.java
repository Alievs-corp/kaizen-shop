package az.kaizenshop.catalog.admin;

import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.catalog.admin.AdminCatalogDtos.AdminProductRow;
import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/products")
@PreAuthorize("hasAuthority('CATALOG')")
@SecurityRequirement(name = "bearerAuth")
public class AdminProductController {

    private final AdminProductService service;
    private final AdminProductBulkService bulk;

    public AdminProductController(AdminProductService service, AdminProductBulkService bulk) {
        this.service = service;
        this.bulk = bulk;
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('CATALOG','MYSTERY_BOXES','WISHLIST')")
    public ApiResponse<PageResponse<AdminProductRow>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) ProductStatus status,
            @RequestParam(required = false) UUID sellerId,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.list(q, category, status, sellerId, sort, page, size));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('CATALOG','MYSTERY_BOXES')")
    public ApiResponse<AdminProductDetail> product(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminProductDetail> create(@Valid @RequestBody AdminProductRequest request) {
        return ApiResponse.ok(service.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<AdminProductDetail> update(
            @PathVariable UUID id, @Valid @RequestBody AdminProductRequest request) {
        return ApiResponse.ok(service.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<AdminProductDetail> changeStatus(
            @PathVariable UUID id, @Valid @RequestBody AdminProductStatusRequest request) {
        return ApiResponse.ok(service.changeStatus(id, request.status()));
    }

    @PostMapping("/bulk")
    public ApiResponse<AdminProductBulkResult> updateMany(@Valid @RequestBody AdminProductBulkRequest request) {
        return ApiResponse.ok(bulk.apply(request));
    }
}
