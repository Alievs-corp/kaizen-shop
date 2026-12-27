package az.kaizenshop.wishlist;

import az.kaizenshop.catalog.IdCount;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FavouriteRepository extends JpaRepository<Favourite, UUID> {

    @Query("select f.productId from Favourite f where f.userId = :userId order by f.createdAt desc, f.id")
    List<UUID> findProductIds(@Param("userId") UUID userId);

    @Query("select new az.kaizenshop.catalog.IdCount(f.productId, count(f)) from Favourite f group by f.productId")
    List<IdCount> countByProduct();

    @Modifying
    @Query(
            value = "insert into favourites (id, user_id, product_id, created_at, updated_at) "
                    + "values (:id, :userId, :productId, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(
            @Param("id") UUID id,
            @Param("userId") UUID userId,
            @Param("productId") UUID productId,
            @Param("at") Instant at);

    @Modifying
    @Query("delete from Favourite f where f.userId = :userId and f.productId = :productId")
    void remove(@Param("userId") UUID userId, @Param("productId") UUID productId);
}
