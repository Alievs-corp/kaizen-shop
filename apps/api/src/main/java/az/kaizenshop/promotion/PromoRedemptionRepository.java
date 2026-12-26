package az.kaizenshop.promotion;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PromoRedemptionRepository extends JpaRepository<PromoRedemption, UUID> {

    Optional<PromoRedemption> findByOrderId(UUID orderId);

    long countByCodeIdAndUserIdAndReleasedAtIsNull(UUID codeId, UUID userId);

    boolean existsByCodeId(UUID codeId);
}
