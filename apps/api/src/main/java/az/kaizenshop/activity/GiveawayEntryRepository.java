package az.kaizenshop.activity;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GiveawayEntryRepository extends JpaRepository<GiveawayEntry, UUID> {

    @EntityGraph(attributePaths = "giveaway")
    Optional<GiveawayEntry> findByGiveawayIdAndUserId(UUID giveawayId, UUID userId);

    boolean existsByGiveawayIdAndUserId(UUID giveawayId, UUID userId);

    boolean existsByGiveawayId(UUID giveawayId);

    List<GiveawayEntry> findByGiveawayIdOrderByCreatedAtAscIdAsc(UUID giveawayId);

    @EntityGraph(attributePaths = "giveaway")
    Page<GiveawayEntry> findByUserIdAndGiveawayActiveTrue(UUID userId, Pageable pageable);
}
