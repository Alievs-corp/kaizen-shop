package az.kaizenshop.notification;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BroadcastDeliveryRepository extends JpaRepository<BroadcastDelivery, UUID> {

    record StatusCount(UUID broadcastId, DeliveryStatus status, long count) {
    }

    @Modifying
    @Query(
            value = "insert into broadcast_deliveries "
                    + "(id, broadcast_id, user_id, status, attempts, next_attempt_at, created_at, updated_at) "
                    + "select gen_random_uuid(), :broadcastId, p.user_id, 'PENDING', 0, :at, :at, :at "
                    + "from notification_preferences p "
                    + "where (:topic = 'SMS' and p.sms_consent_at is not null) "
                    + "or (:topic = 'STORE_NEWS' and p.in_app_consent_at is not null) "
                    + "or (:topic = 'NEW_PRODUCTS' and p.new_products_consent_at is not null) "
                    + "on conflict do nothing",
            nativeQuery = true)
    int addAudience(
            @Param("broadcastId") UUID broadcastId, @Param("topic") String topic, @Param("at") Instant at);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from BroadcastDelivery d where d.id = :id")
    Optional<BroadcastDelivery> lockById(@Param("id") UUID id);

    @Query("select d.id from BroadcastDelivery d join Broadcast b on b.id = d.broadcastId "
            + "where b.status = az.kaizenshop.notification.BroadcastStatus.SENDING "
            + "and d.status = az.kaizenshop.notification.DeliveryStatus.PENDING and d.nextAttemptAt <= :at "
            + "order by d.nextAttemptAt, d.id")
    List<UUID> findDue(@Param("at") Instant at, Pageable pageable);

    @Modifying
    @Query("update BroadcastDelivery d set d.status = az.kaizenshop.notification.DeliveryStatus.SENDING, "
            + "d.attempts = d.attempts + 1, d.claimedAt = :at, d.updatedAt = :at "
            + "where d.id = :id and d.status = az.kaizenshop.notification.DeliveryStatus.PENDING")
    int claim(@Param("id") UUID id, @Param("at") Instant at);

    @Modifying
    @Query("update BroadcastDelivery d set d.status = az.kaizenshop.notification.DeliveryStatus.UNCONFIRMED, "
            + "d.detail = 'Interrupted while sending', d.updatedAt = :at "
            + "where d.status = az.kaizenshop.notification.DeliveryStatus.SENDING and d.claimedAt < :before")
    void abandonClaims(@Param("before") Instant before, @Param("at") Instant at);

    @Modifying
    @Query("update BroadcastDelivery d set d.status = az.kaizenshop.notification.DeliveryStatus.SKIPPED, "
            + "d.detail = 'Broadcast cancelled', d.updatedAt = :at where d.broadcastId = :broadcastId "
            + "and d.status = az.kaizenshop.notification.DeliveryStatus.PENDING")
    void skipPending(@Param("broadcastId") UUID broadcastId, @Param("at") Instant at);

    @Modifying
    @Query("update BroadcastDelivery d set d.status = az.kaizenshop.notification.DeliveryStatus.PENDING, "
            + "d.attempts = 0, d.nextAttemptAt = :at, d.detail = null, d.updatedAt = :at "
            + "where d.broadcastId = :broadcastId and d.status = az.kaizenshop.notification.DeliveryStatus.FAILED")
    int retryFailed(@Param("broadcastId") UUID broadcastId, @Param("at") Instant at);

    @Query("select new az.kaizenshop.notification.BroadcastDeliveryRepository$StatusCount(d.broadcastId, d.status, "
            + "count(d)) from BroadcastDelivery d where d.broadcastId in :ids group by d.broadcastId, d.status")
    List<StatusCount> countByStatus(@Param("ids") Collection<UUID> ids);
}
