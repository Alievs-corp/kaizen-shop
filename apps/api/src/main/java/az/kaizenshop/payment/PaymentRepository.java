package az.kaizenshop.payment;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {

    List<Payment> findByOrderIdOrderByCreatedAtDesc(UUID orderId);

    Optional<Payment> findFirstByOrderIdAndStatus(UUID orderId, PaymentStatus status);

    Optional<Payment> findFirstByPurchaseIdAndStatus(UUID purchaseId, PaymentStatus status);

    @Query("select p.id from Payment p where p.status in (STARTING, PENDING) and p.nextCheckAt <= :now "
            + "order by p.nextCheckAt")
    List<UUID> findDue(@Param("now") Instant now, Pageable limit);
}
