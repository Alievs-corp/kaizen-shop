package az.kaizenshop.loyalty;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BonusAccountRepository
        extends JpaRepository<BonusAccount, UUID>, JpaSpecificationExecutor<BonusAccount> {

    Optional<BonusAccount> findByUserId(UUID userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from BonusAccount a where a.userId = :userId")
    Optional<BonusAccount> lockByUserId(@Param("userId") UUID userId);

    @Modifying
    @Query(
            value = "insert into bonus_accounts (id, user_id, balance, spent_total, created_at, updated_at) "
                    + "values (:id, :userId, 0, 0, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(@Param("id") UUID id, @Param("userId") UUID userId, @Param("at") Instant at);
}
