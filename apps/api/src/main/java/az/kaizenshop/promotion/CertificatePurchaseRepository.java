package az.kaizenshop.promotion;

import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CertificatePurchaseRepository extends JpaRepository<CertificatePurchase, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from CertificatePurchase p where p.id = :id")
    Optional<CertificatePurchase> lockById(@Param("id") UUID id);

    Optional<CertificatePurchase> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByIdAndStatusIn(UUID id, Collection<PurchaseStatus> statuses);

    Page<CertificatePurchase> findByUserIdAndStatusNot(UUID userId, PurchaseStatus status, Pageable page);

    long countByPaidAtGreaterThanEqualAndPaidAtLessThan(Instant from, Instant to);

    @Query("select coalesce(sum(p.amount), 0) from CertificatePurchase p where p.paidAt >= :from and p.paidAt < :to")
    BigDecimal sumPaid(@Param("from") Instant from, @Param("to") Instant to);
}
