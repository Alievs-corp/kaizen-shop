package az.kaizenshop.seller;

import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.catalog.StockStatus;
import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.seller.SellerProductDtos.SellerProduct;
import az.kaizenshop.seller.SellerProductDtos.SellerProductRequest;
import az.kaizenshop.seller.SellerProductDtos.SellerProductRow;
import az.kaizenshop.seller.SellerProductDtos.StockRequest;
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
@RequestMapping("/seller/products")
@PreAuthorize("hasRole('SELLER')")
@SecurityRequirement(name = "bearerAuth")
public class SellerProductController {

    private final SellerProductService service;

    public SellerProductController(SellerProductService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<SellerProductRow>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ProductStatus status,
            @RequestParam(required = false) StockStatus stock,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.list(CurrentUser.id(), q, status, stock, sort, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<SellerProduct> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(CurrentUser.id(), id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<SellerProduct> create(@Valid @RequestBody SellerProductRequest request) {
        return ApiResponse.ok(service.create(CurrentUser.id(), request));
    }

    @PutMapping("/{id}")
    public ApiResponse<SellerProduct> update(
            @PathVariable UUID id, @Valid @RequestBody SellerProductRequest request) {
        return ApiResponse.ok(service.update(CurrentUser.id(), id, request));
    }

    @PatchMapping("/{id}/stock")
    public ApiResponse<SellerProduct> restock(@PathVariable UUID id, @Valid @RequestBody StockRequest request) {
        return ApiResponse.ok(service.restock(CurrentUser.id(), id, request));
    }
}
