package az.kaizenshop.loyalty;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LoyaltyRulesRepository extends JpaRepository<LoyaltyRules, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from LoyaltyRules r where r.id = :id")
    Optional<LoyaltyRules> lockById(@Param("id") UUID id);

    @Modifying
    @Query(
            value = "insert into loyalty_rules (id, active, earn_percent, max_spend_percent, min_spend_total, "
                    + "referrer_bonus, referee_bonus, created_at, updated_at) "
                    + "values (:id, false, 0, 0, 0, 0, 0, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(@Param("id") UUID id, @Param("at") Instant at);
}
