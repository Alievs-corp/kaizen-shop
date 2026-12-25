package az.kaizenshop.support;

import az.kaizenshop.user.UserContact;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public final class SupportDtos {

    private SupportDtos() {
    }

    public record MessageRequest(@NotBlank @Size(max = 2000) String text) {
    }

    public record ReadRequest(@NotNull UUID messageId) {
    }

    public record ConversationResponse(
            UUID id,
            ConversationStatus status,
            String lastMessage,
            MessageAuthor lastMessageAuthor,
            Instant lastMessageAt,
            long unreadCount,
            Instant createdAt) {

        static ConversationResponse from(SupportConversation conversation, long unreadCount) {
            return new ConversationResponse(
                    conversation.getId(),
                    conversation.getStatus(),
                    conversation.getLastMessageText(),
                    conversation.getLastMessageAuthor(),
                    conversation.getLastMessageAt(),
                    unreadCount,
                    conversation.getCreatedAt());
        }
    }

    public record MessageResponse(UUID id, MessageAuthor author, String text, Instant createdAt) {

        static MessageResponse from(SupportMessage message) {
            return new MessageResponse(
                    message.getId(), message.getAuthor(), message.getText(), message.getCreatedAt());
        }
    }

    public record ConversationStatusChange(@NotNull ConversationStatus status) {
    }

    public record AssigneeChange(UUID assigneeId) {
    }

    public record AdminConversation(
            UUID id,
            ConversationStatus status,
            UserContact customer,
            UserContact assignee,
            String lastMessage,
            MessageAuthor lastMessageAuthor,
            Instant lastMessageAt,
            long unreadCount,
            Instant createdAt) {

        static AdminConversation from(
                SupportConversation conversation, Map<UUID, UserContact> people, long unreadCount) {
            UUID assigneeId = conversation.getAssigneeId();
            return new AdminConversation(
                    conversation.getId(),
                    conversation.getStatus(),
                    people.get(conversation.getUserId()),
                    assigneeId == null ? null : people.get(assigneeId),
                    conversation.getLastMessageText(),
                    conversation.getLastMessageAuthor(),
                    conversation.getLastMessageAt(),
                    unreadCount,
                    conversation.getCreatedAt());
        }
    }

    public record AdminMessage(UUID id, MessageAuthor author, UserContact sender, String text, Instant createdAt) {

        static AdminMessage from(SupportMessage message, UserContact sender) {
            return new AdminMessage(
                    message.getId(), message.getAuthor(), sender, message.getText(), message.getCreatedAt());
        }
    }
}
