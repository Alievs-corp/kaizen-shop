package az.kaizenshop.notification;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationPreferenceRepository extends JpaRepository<NotificationPreference, UUID> {

    Optional<NotificationPreference> findByUserId(UUID userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from NotificationPreference p where p.userId = :userId")
    Optional<NotificationPreference> lockByUserId(@Param("userId") UUID userId);

    @Modifying
    @Query(
            value = "insert into notification_preferences (id, user_id, created_at, updated_at) "
                    + "values (:id, :userId, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(@Param("id") UUID id, @Param("userId") UUID userId, @Param("at") Instant at);

    long countBySmsConsentAtIsNotNull();

    long countByInAppConsentAtIsNotNull();

    long countByNewProductsConsentAtIsNotNull();
}
