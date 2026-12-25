package az.kaizenshop.support;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SupportMessageRepository extends JpaRepository<SupportMessage, UUID> {

    record Unread(UUID conversationId, long count) {
    }

    Page<SupportMessage> findByConversationId(UUID conversationId, Pageable pageable);

    Optional<SupportMessage> findByIdAndConversationId(UUID id, UUID conversationId);

    @Query("select new az.kaizenshop.support.SupportMessageRepository$Unread(c.id, count(m)) "
            + "from SupportMessage m join SupportConversation c on c.id = m.conversationId "
            + "where c.id in :ids and m.author = az.kaizenshop.support.MessageAuthor.CUSTOMER "
            + "and (c.staffReadAt is null or m.createdAt > c.staffReadAt) group by c.id")
    List<Unread> unreadByStaff(@Param("ids") Collection<UUID> ids);

    @Query("select new az.kaizenshop.support.SupportMessageRepository$Unread(c.id, count(m)) "
            + "from SupportMessage m join SupportConversation c on c.id = m.conversationId "
            + "where c.id in :ids and m.author = az.kaizenshop.support.MessageAuthor.STAFF "
            + "and (c.customerReadAt is null or m.createdAt > c.customerReadAt) group by c.id")
    List<Unread> unreadByCustomer(@Param("ids") Collection<UUID> ids);
}
