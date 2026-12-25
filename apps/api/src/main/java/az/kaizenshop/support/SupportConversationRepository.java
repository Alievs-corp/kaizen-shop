package az.kaizenshop.support;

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

public interface SupportConversationRepository
        extends JpaRepository<SupportConversation, UUID>, JpaSpecificationExecutor<SupportConversation> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from SupportConversation c where c.id = :id")
    Optional<SupportConversation> lockById(@Param("id") UUID id);

    Optional<SupportConversation> findByIdAndUserId(UUID id, UUID userId);

    Page<SupportConversation> findByUserId(UUID userId, Pageable pageable);
}
