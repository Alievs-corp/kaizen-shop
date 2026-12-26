package az.kaizenshop.promotion;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PromoCodeRepository extends JpaRepository<PromoCode, UUID>, JpaSpecificationExecutor<PromoCode> {

    Optional<PromoCode> findByCode(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from PromoCode c where c.code = :code")
    Optional<PromoCode> lockByCode(@Param("code") String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from PromoCode c where c.id = :id")
    Optional<PromoCode> lockById(@Param("id") UUID id);

    @Query("select c from PromoCode c where c.userId = :userId and c.active = true and c.startsAt <= :now "
            + "and (c.endsAt is null or c.endsAt > :now) and (c.maxUses is null or c.usedCount < c.maxUses) "
            + "order by c.createdAt desc, c.id")
    List<PromoCode> findOffers(@Param("userId") UUID userId, @Param("now") Instant now);
}
