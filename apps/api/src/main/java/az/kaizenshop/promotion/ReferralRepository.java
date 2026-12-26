package az.kaizenshop.promotion;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReferralRepository extends JpaRepository<Referral, UUID> {

    Optional<Referral> findByRefereeId(UUID refereeId);

    long countByReferrerId(UUID referrerId);

    long countByReferrerIdAndRewardedAtIsNotNullAndReversedAtIsNull(UUID referrerId);

    @Modifying
    @Query(
            value = "insert into referrals (id, referrer_id, referee_id, pair, created_at, updated_at) "
                    + "values (:id, :referrerId, :refereeId, :pair, :at, :at) on conflict do nothing",
            nativeQuery = true)
    int insertIfAbsent(
            @Param("id") UUID id,
            @Param("referrerId") UUID referrerId,
            @Param("refereeId") UUID refereeId,
            @Param("pair") String pair,
            @Param("at") Instant at);
}
