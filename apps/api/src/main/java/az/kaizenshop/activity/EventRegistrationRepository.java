package az.kaizenshop.activity;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, UUID> {

    Optional<EventRegistration> findByEventIdAndUserId(UUID eventId, UUID userId);

    boolean existsByEventIdAndUserId(UUID eventId, UUID userId);

    boolean existsByEventId(UUID eventId);

    List<EventRegistration> findByEventIdOrderByCreatedAtAscIdAsc(UUID eventId);

    @EntityGraph(attributePaths = "event")
    Page<EventRegistration> findByUserIdAndEventActiveTrue(UUID userId, Pageable pageable);
}
