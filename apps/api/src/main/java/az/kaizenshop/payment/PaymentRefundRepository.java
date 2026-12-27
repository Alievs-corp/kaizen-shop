package az.kaizenshop.payment;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRefundRepository extends JpaRepository<PaymentRefund, UUID> {

    List<PaymentRefund> findByOrderIdOrderByCreatedAtDesc(UUID orderId);

    List<PaymentRefund> findByPurchaseIdOrderByCreatedAtDesc(UUID purchaseId);

    List<PaymentRefund> findByPaymentIdAndStatus(UUID paymentId, RefundStatus status);

    Optional<PaymentRefund> findByPurchaseIdAndRequestId(UUID purchaseId, UUID requestId);

    Optional<PaymentRefund> findByOrderIdAndRequestId(UUID orderId, UUID requestId);

    @Query("select r.orderId from PaymentRefund r where r.id = :id")
    Optional<UUID> findOrderId(@Param("id") UUID id);

    @Query("select r.purchaseId from PaymentRefund r where r.id = :id")
    Optional<UUID> findPurchaseId(@Param("id") UUID id);

    @Query("select coalesce(sum(r.money), 0) from PaymentRefund r where r.purchaseId is not null and r.kind = STAFF "
            + "and r.status = DONE and r.createdAt >= :from and r.createdAt < :to")
    BigDecimal sumCertificates(@Param("from") Instant from, @Param("to") Instant to);

    @Query("select coalesce(sum(r.goods), 0) from PaymentRefund r where r.kind = STAFF and r.status = DONE "
            + "and r.createdAt >= :from and r.createdAt < :to")
    BigDecimal sumGoods(@Param("from") Instant from, @Param("to") Instant to);

    @Query("select r.id from PaymentRefund r where r.status in (PENDING, SENDING) and r.nextCheckAt <= :now "
            + "order by r.nextCheckAt")
    List<UUID> findDue(@Param("now") Instant now, Pageable limit);
}
