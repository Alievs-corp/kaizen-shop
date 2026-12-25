package az.kaizenshop.catalog;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from ProductVariant v where v.product.id in :productIds order by v.id")
    List<ProductVariant> lockByProductIds(@Param("productIds") Collection<UUID> productIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from ProductVariant v where v.id in :ids order by v.id")
    List<ProductVariant> lockByIds(@Param("ids") Collection<UUID> ids);

    @EntityGraph(attributePaths = "product")
    List<ProductVariant> findByIdIn(Collection<UUID> ids);

    Optional<ProductVariant> findBySku(String sku);

    @EntityGraph(attributePaths = "product")
    List<ProductVariant> findByIdInAndActiveTrueAndProductStatus(Collection<UUID> ids, ProductStatus status);
}
