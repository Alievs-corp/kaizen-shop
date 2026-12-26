package az.kaizenshop.delivery;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.delivery.DeliveryDtos.DeliveryOption;
import az.kaizenshop.delivery.DeliveryDtos.DeliveryZoneOption;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class DeliveryService {

    private final DeliveryZoneRepository zones;

    public DeliveryService(DeliveryZoneRepository zones) {
        this.zones = zones;
    }

    public List<DeliveryZoneOption> active() {
        return zones.findActive().stream().map(DeliveryZoneOption::from).toList();
    }

    public DeliveryOption option(UUID zoneId, BigDecimal goodsTotal) {
        DeliveryZone zone = zones.findById(zoneId)
                .filter(DeliveryZone::isActive)
                .orElseThrow(() -> ApiException.invalid("delivery.zoneId", "Delivery to this area is not available"));
        return new DeliveryOption(zone.getId(), zone.getName(), zone.feeFor(goodsTotal));
    }
}
