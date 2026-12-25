package az.kaizenshop.support;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "support_conversations")
public class SupportConversation extends BaseEntity {

    static final int PREVIEW_LENGTH = 200;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "assignee_id")
    private UUID assigneeId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ConversationStatus status = ConversationStatus.OPEN;

    @Column(name = "last_message_text", nullable = false, length = PREVIEW_LENGTH)
    private String lastMessageText;

    @Enumerated(EnumType.STRING)
    @Column(name = "last_message_author", nullable = false, length = 20)
    private MessageAuthor lastMessageAuthor;

    @Column(name = "last_message_at", nullable = false)
    private Instant lastMessageAt;

    @Column(name = "customer_read_at")
    private Instant customerReadAt;

    @Column(name = "staff_read_at")
    private Instant staffReadAt;
}
