package az.kaizenshop.delivery;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import az.kaizenshop.delivery.DeliveryDtos.AdminDeliveryZone;
import az.kaizenshop.delivery.DeliveryDtos.DeliveryZoneRequest;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminDeliveryService {

    private static final String ENTITY = "DeliveryZone";

    private final DeliveryZoneRepository zones;
    private final AuditService audit;

    public AdminDeliveryService(DeliveryZoneRepository zones, AuditService audit) {
        this.zones = zones;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminDeliveryZone> list() {
        return zones.findOrdered().stream().map(AdminDeliveryZone::from).toList();
    }

    @Transactional
    public AdminDeliveryZone create(DeliveryZoneRequest request) {
        DeliveryZone zone = new DeliveryZone();
        apply(zone, request);
        AdminDeliveryZone after = AdminDeliveryZone.from(zones.saveAndFlush(zone));
        audit.record("DELIVERY_ZONE_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminDeliveryZone update(UUID id, DeliveryZoneRequest request) {
        DeliveryZone zone = find(id);
        AdminDeliveryZone before = AdminDeliveryZone.from(zone);
        apply(zone, request);
        zones.flush();
        AdminDeliveryZone after = AdminDeliveryZone.from(zone);
        audit.record("DELIVERY_ZONE_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        DeliveryZone zone = find(id);
        AdminDeliveryZone before = AdminDeliveryZone.from(zone);
        zones.delete(zone);
        zones.flush();
        audit.record("DELIVERY_ZONE_DELETE", ENTITY, id, before, null);
    }

    private static void apply(DeliveryZone zone, DeliveryZoneRequest request) {
        zone.setName(LocalizedText.of(request.name().az(), request.name().ru(), request.name().en()));
        zone.setFee(Money.of(request.fee()));
        zone.setFreeFrom(Money.nullable(request.freeFrom()));
        if (request.sortOrder() != null) {
            zone.setSortOrder(request.sortOrder());
        }
        zone.setActive(request.active());
    }

    private DeliveryZone find(UUID id) {
        return zones.findById(id).orElseThrow(() -> ApiException.notFound("Delivery zone not found"));
    }
}
