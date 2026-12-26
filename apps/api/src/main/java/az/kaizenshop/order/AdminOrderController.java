package az.kaizenshop.order;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.order.AdminOrderDtos.AdminOrderDetail;
import az.kaizenshop.order.AdminOrderDtos.AdminOrderRow;
import az.kaizenshop.order.AdminOrderDtos.StatusChange;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.time.Instant;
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
@RequestMapping("/admin/orders")
@PreAuthorize("hasAuthority('ORDERS')")
@SecurityRequirement(name = "bearerAuth")
public class AdminOrderController {

    private final AdminOrderService service;

    public AdminOrderController(AdminOrderService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<AdminOrderRow>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) Fulfilment fulfilment,
            @RequestParam(required = false) UUID branchId,
            @RequestParam(required = false) UUID userId,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        AdminOrderService.Filter filter =
                new AdminOrderService.Filter(q, status, fulfilment, branchId, userId, from, to);
        return ApiResponse.ok(service.list(filter, sort, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<AdminOrderDetail> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(id));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<AdminOrderDetail> change(@PathVariable UUID id, @Valid @RequestBody StatusChange change) {
        return ApiResponse.ok(service.change(CurrentUser.id(), id, change));
    }
}
