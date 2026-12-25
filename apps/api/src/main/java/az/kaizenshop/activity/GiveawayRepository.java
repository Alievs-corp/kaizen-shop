package az.kaizenshop.activity;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GiveawayRepository extends JpaRepository<Giveaway, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Giveaway e where e.id = :id")
    Optional<Giveaway> lockById(@Param("id") UUID id);

    Optional<Giveaway> findBySlug(String slug);

    List<Giveaway> findAllByOrderByClosesAtDescSlugAsc();

    Page<Giveaway> findByActiveTrue(Pageable pageable);
}
