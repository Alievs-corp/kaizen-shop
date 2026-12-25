package az.kaizenshop.notification;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BroadcastRepository extends JpaRepository<Broadcast, UUID>, JpaSpecificationExecutor<Broadcast> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Broadcast b where b.id = :id")
    Optional<Broadcast> lockById(@Param("id") UUID id);

    boolean existsByAnnouncedProductId(UUID productId);

    @Modifying
    @Query("update Broadcast b set b.status = az.kaizenshop.notification.BroadcastStatus.SENT, b.finishedAt = :at, "
            + "b.updatedAt = :at where b.status = az.kaizenshop.notification.BroadcastStatus.SENDING "
            + "and not exists (select d.id from BroadcastDelivery d where d.broadcastId = b.id and d.status in "
            + "(az.kaizenshop.notification.DeliveryStatus.PENDING, az.kaizenshop.notification.DeliveryStatus.SENDING))")
    void finishDelivered(@Param("at") Instant at);
}
