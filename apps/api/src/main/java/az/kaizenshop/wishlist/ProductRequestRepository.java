package az.kaizenshop.wishlist;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRequestRepository
        extends JpaRepository<ProductRequest, UUID>, JpaSpecificationExecutor<ProductRequest> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from ProductRequest r where r.id = :id")
    Optional<ProductRequest> lockById(@Param("id") UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from ProductRequest r where r.nameKey = :nameKey")
    Optional<ProductRequest> lockByNameKey(@Param("nameKey") String nameKey);

    @Modifying
    @Query(
            value = "insert into product_requests "
                    + "(id, author_id, name, name_key, link, status, vote_count, created_at, updated_at) "
                    + "values (:id, :authorId, :name, :nameKey, :link, 'PENDING', 0, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(
            @Param("id") UUID id,
            @Param("authorId") UUID authorId,
            @Param("name") String name,
            @Param("nameKey") String nameKey,
            @Param("link") String link,
            @Param("at") Instant at);

    Page<ProductRequest> findByAuthorId(UUID authorId, Pageable pageable);
}
