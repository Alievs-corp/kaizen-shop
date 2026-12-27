package az.kaizenshop.seller;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface CommissionRulesRepository extends JpaRepository<CommissionRules, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from CommissionRules r where r.id = :id")
    Optional<CommissionRules> lockById(@Param("id") UUID id);

    @Modifying
    @Query(
            value = "insert into commission_rules (id, default_percent, created_at, updated_at) "
                    + "values (:id, 0, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(@Param("id") UUID id, @Param("at") Instant at);
}
