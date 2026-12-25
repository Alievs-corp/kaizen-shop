package az.kaizenshop.review;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, UUID>, JpaSpecificationExecutor<Review> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Review r where r.id = :id")
    Optional<Review> lockById(@Param("id") UUID id);

    boolean existsByUserIdAndTargetKey(UUID userId, String targetKey);

    Page<Review> findByTargetKeyAndStatus(String targetKey, ReviewStatus status, Pageable pageable);

    Page<Review> findByUserId(UUID userId, Pageable pageable);

    @Query("select new az.kaizenshop.review.ReviewScore(coalesce(sum(r.rating), 0), count(r)) from Review r "
            + "where r.targetKey = :targetKey and r.status = :status")
    ReviewScore score(@Param("targetKey") String targetKey, @Param("status") ReviewStatus status);
}
