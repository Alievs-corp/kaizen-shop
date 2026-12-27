package az.kaizenshop.seller;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.seller.SellerDtos.AdminSeller;
import az.kaizenshop.seller.SellerDtos.SellerCreate;
import az.kaizenshop.seller.SellerDtos.SellerUpdate;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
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
@RequestMapping("/admin/sellers")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminSellerController {

    private final AdminSellerService service;

    public AdminSellerController(AdminSellerService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<AdminSeller>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.list(q, active, sort, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<AdminSeller> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminSeller> create(@Valid @RequestBody SellerCreate request) {
        return ApiResponse.ok(service.create(CurrentUser.id(), request));
    }

    @PutMapping("/{id}")
    public ApiResponse<AdminSeller> update(@PathVariable UUID id, @Valid @RequestBody SellerUpdate request) {
        return ApiResponse.ok(service.update(id, request));
    }
}
