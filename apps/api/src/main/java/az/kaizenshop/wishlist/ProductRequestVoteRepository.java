package az.kaizenshop.wishlist;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRequestVoteRepository extends JpaRepository<ProductRequestVote, UUID> {

    @Modifying
    @Query(
            value = "insert into product_request_votes (id, request_id, user_id, created_at, updated_at) "
                    + "values (:id, :requestId, :userId, :at, :at) on conflict do nothing",
            nativeQuery = true)
    void insertIfAbsent(
            @Param("id") UUID id,
            @Param("requestId") UUID requestId,
            @Param("userId") UUID userId,
            @Param("at") Instant at);

    @Modifying
    @Query("delete from ProductRequestVote v where v.requestId = :requestId and v.userId = :userId")
    void remove(@Param("requestId") UUID requestId, @Param("userId") UUID userId);

    int countByRequestId(UUID requestId);

    @Query("select v.userId from ProductRequestVote v where v.requestId = :requestId")
    List<UUID> findVoters(@Param("requestId") UUID requestId);

    @Query("select v.requestId from ProductRequestVote v where v.userId = :userId and v.requestId in :requestIds")
    Set<UUID> findVoted(@Param("userId") UUID userId, @Param("requestIds") Collection<UUID> requestIds);
}
