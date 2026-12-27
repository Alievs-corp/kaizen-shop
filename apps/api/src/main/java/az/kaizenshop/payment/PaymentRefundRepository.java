package az.kaizenshop.payment;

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

    Optional<PaymentRefund> findByOrderIdAndRequestId(UUID orderId, UUID requestId);

    @Query("select r.orderId from PaymentRefund r where r.id = :id")
    Optional<UUID> findOrderId(@Param("id") UUID id);

    @Query("select r.id from PaymentRefund r where r.status in (PENDING, SENDING) and r.nextCheckAt <= :now "
            + "order by r.nextCheckAt")
    List<UUID> findDue(@Param("now") Instant now, Pageable limit);
}
