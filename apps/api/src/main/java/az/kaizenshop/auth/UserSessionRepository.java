package az.kaizenshop.auth;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserSessionRepository extends JpaRepository<UserSession, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from UserSession s where s.id = :id and s.userId = :userId")
    Optional<UserSession> lockOwn(@Param("id") UUID id, @Param("userId") UUID userId);

    boolean existsByIdAndUserIdAndExpiresAtAfter(UUID id, UUID userId, Instant now);

    List<UserSession> findByUserIdAndExpiresAtAfterOrderByLastUsedAtDescIdAsc(UUID userId, Instant now);

    @Modifying
    @Query("delete from UserSession s where s.id = :id and s.userId = :userId")
    int deleteOwn(@Param("id") UUID id, @Param("userId") UUID userId);

    @Modifying
    @Query("delete from UserSession s where s.userId = :userId")
    int deleteAllOf(@Param("userId") UUID userId);

    @Modifying
    @Query("delete from UserSession s where s.userId = :userId and s.expiresAt <= :now")
    void deleteExpired(@Param("userId") UUID userId, @Param("now") Instant now);
}
