package az.kaizenshop.seller;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

interface SellerRepository extends JpaRepository<Seller, UUID>, JpaSpecificationExecutor<Seller> {

    Optional<Seller> findByOwnerIdAndStatus(UUID ownerId, SellerStatus status);

    boolean existsByOwnerIdAndStatus(UUID ownerId, SellerStatus status);

    boolean existsBySlug(String slug);
}
