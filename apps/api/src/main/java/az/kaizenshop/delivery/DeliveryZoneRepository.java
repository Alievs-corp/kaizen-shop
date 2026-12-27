package az.kaizenshop.delivery;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface DeliveryZoneRepository extends JpaRepository<DeliveryZone, UUID> {

    @Query("select z from DeliveryZone z order by z.sortOrder, z.name.az, z.id")
    List<DeliveryZone> findOrdered();

    @Query("select z from DeliveryZone z where z.active = true order by z.sortOrder, z.name.az, z.id")
    List<DeliveryZone> findActive();
}
