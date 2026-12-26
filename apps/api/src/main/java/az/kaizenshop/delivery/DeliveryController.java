package az.kaizenshop.delivery;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.delivery.DeliveryDtos.DeliveryZoneOption;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DeliveryController {

    private final DeliveryService delivery;

    public DeliveryController(DeliveryService delivery) {
        this.delivery = delivery;
    }

    @GetMapping("/delivery/zones")
    public ApiResponse<List<DeliveryZoneOption>> zones() {
        return ApiResponse.ok(delivery.active());
    }
}
