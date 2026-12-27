package az.kaizenshop.wishlist;

import jakarta.persistence.LockModeType;
import az.kaizenshop.catalog.IdCount;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StockAlertRepository extends JpaRepository<StockAlert, UUID> {

    @Query("select a.productId from StockAlert a where a.userId = :userId order by a.createdAt desc, a.id")
    List<UUID> findProductIds(@Param("userId") UUID userId);

    @Query("select distinct a.productId from StockAlert a where a.productId in :productIds")
    Set<UUID> findAwaited(@Param("productIds") Collection<UUID> productIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from StockAlert a where a.productId = :productId order by a.id")
    List<StockAlert> lockSubscribers(@Param("productId") UUID productId);

    @Query("select new az.kaizenshop.catalog.IdCount(a.productId, count(a)) from StockAlert a group by a.productId")
    List<IdCount> countByProduct();

    @Modifying
    @Query(
            value = "insert into stock_alerts (id, user_id, product_id, created_at, updated_at) "
                    + "values (:id, :userId, :productId, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(
            @Param("id") UUID id,
            @Param("userId") UUID userId,
            @Param("productId") UUID productId,
            @Param("at") Instant at);

    @Modifying
    @Query("delete from StockAlert a where a.userId = :userId and a.productId = :productId")
    void remove(@Param("userId") UUID userId, @Param("productId") UUID productId);

    @Modifying
    @Query("delete from StockAlert a where a.productId = :productId and a.userId in :userIds")
    void removeAll(@Param("productId") UUID productId, @Param("userIds") Collection<UUID> userIds);
}
