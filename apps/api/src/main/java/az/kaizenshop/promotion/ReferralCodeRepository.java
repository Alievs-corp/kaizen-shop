package az.kaizenshop.promotion;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReferralCodeRepository extends JpaRepository<ReferralCode, UUID> {

    Optional<ReferralCode> findByUserId(UUID userId);

    Optional<ReferralCode> findByCode(String code);

    @Modifying
    @Query(
            value = "insert into referral_codes (id, user_id, code, created_at, updated_at) "
                    + "values (:id, :userId, :code, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(
            @Param("id") UUID id, @Param("userId") UUID userId, @Param("code") String code, @Param("at") Instant at);
}
