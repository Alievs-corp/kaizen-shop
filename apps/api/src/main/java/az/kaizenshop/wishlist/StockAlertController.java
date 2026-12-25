package az.kaizenshop.wishlist;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/stock-alerts")
@SecurityRequirement(name = "bearerAuth")
public class StockAlertController {

    private final StockAlertService service;

    public StockAlertController(StockAlertService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<List<UUID>> list() {
        return ApiResponse.ok(service.list(CurrentUser.id()));
    }

    @PutMapping("/{productId}")
    public ApiResponse<List<UUID>> subscribe(@PathVariable UUID productId) {
        return ApiResponse.ok(service.subscribe(CurrentUser.id(), productId));
    }

    @DeleteMapping("/{productId}")
    public ApiResponse<List<UUID>> unsubscribe(@PathVariable UUID productId) {
        return ApiResponse.ok(service.unsubscribe(CurrentUser.id(), productId));
    }
}
