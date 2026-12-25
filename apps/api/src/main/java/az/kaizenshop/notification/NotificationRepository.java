package az.kaizenshop.notification;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {

    @Query("select n from Notification n where n.userId = :userId and (:unread = false or n.readAt is null) "
            + "order by n.createdAt desc, n.id")
    Page<Notification> findForUser(@Param("userId") UUID userId, @Param("unread") boolean unread, Pageable pageable);

    @Modifying
    @Query("update Notification n set n.readAt = :at, n.updatedAt = :at where n.userId = :userId and n.readAt is null")
    void markRead(@Param("userId") UUID userId, @Param("at") Instant at);
}
