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

public interface QuestRepository extends JpaRepository<Quest, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select q from Quest q where q.id = :id")
    Optional<Quest> lockById(@Param("id") UUID id);

    Optional<Quest> findBySlug(String slug);

    List<Quest> findAllByOrderByClosesAtDescSlugAsc();

    @Query(
            value = "select q from Quest q where q.active = true order by "
                    + "case when q.closesAt <= :now then 3 when q.opensAt > :now then 1 "
                    + "when q.maxWinners is not null and q.approvedCount >= q.maxWinners then 2 else 0 end, "
                    + "case when q.closesAt > :now then q.closesAt end asc, q.closesAt desc, q.id",
            countQuery = "select count(q) from Quest q where q.active = true")
    Page<Quest> findVisible(@Param("now") Instant now, Pageable pageable);
}
