package az.kaizenshop.activity;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GiveawayDrawRepository extends JpaRepository<GiveawayDraw, UUID> {

    Optional<GiveawayDraw> findByGiveawayId(UUID giveawayId);
}
