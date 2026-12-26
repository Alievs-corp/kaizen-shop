package az.kaizenshop.user;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.user.AdminCustomerDtos.CustomerDetail;
import az.kaizenshop.user.AdminCustomerDtos.CustomerRow;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/customers")
@PreAuthorize("hasAuthority('CUSTOMERS')")
@SecurityRequirement(name = "bearerAuth")
public class AdminCustomerController {

    private final AdminCustomerService service;

    public AdminCustomerController(AdminCustomerService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<CustomerRow>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.list(q, status, sort, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<CustomerDetail> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(id));
    }
}
