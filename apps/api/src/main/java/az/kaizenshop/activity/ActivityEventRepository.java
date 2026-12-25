package az.kaizenshop.activity;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ActivityEventRepository extends JpaRepository<ActivityEvent, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from ActivityEvent e where e.id = :id")
    Optional<ActivityEvent> lockById(@Param("id") UUID id);

    Optional<ActivityEvent> findBySlug(String slug);

    List<ActivityEvent> findAllByOrderByStartsAtDescSlugAsc();

    Page<ActivityEvent> findByActiveTrueAndEndsAtGreaterThanEqual(Instant now, Pageable pageable);

    Page<ActivityEvent> findByActiveTrueAndEndsAtLessThan(Instant now, Pageable pageable);
}
