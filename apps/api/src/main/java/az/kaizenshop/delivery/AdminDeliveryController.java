package az.kaizenshop.delivery;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.delivery.DeliveryDtos.AdminDeliveryZone;
import az.kaizenshop.delivery.DeliveryDtos.DeliveryZoneRequest;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/delivery-zones")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminDeliveryController {

    private final AdminDeliveryService service;

    public AdminDeliveryController(AdminDeliveryService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ORDERS')")
    public ApiResponse<List<AdminDeliveryZone>> list() {
        return ApiResponse.ok(service.list());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminDeliveryZone> create(@Valid @RequestBody DeliveryZoneRequest request) {
        return ApiResponse.ok(service.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<AdminDeliveryZone> update(
            @PathVariable UUID id, @Valid @RequestBody DeliveryZoneRequest request) {
        return ApiResponse.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ApiResponse.ok("Deleted", null);
    }
}
