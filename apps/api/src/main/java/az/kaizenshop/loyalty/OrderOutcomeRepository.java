package az.kaizenshop.loyalty;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface OrderOutcomeRepository extends Repository<OrderOutcome, UUID> {

    Optional<OrderOutcome> findByOrderId(UUID orderId);

    @Modifying
    @Query(
            value = "insert into order_outcomes (id, order_id, kind, created_at, updated_at) "
                    + "values (:id, :orderId, :kind, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(
            @Param("id") UUID id, @Param("orderId") UUID orderId, @Param("kind") String kind, @Param("at") Instant at);
}
