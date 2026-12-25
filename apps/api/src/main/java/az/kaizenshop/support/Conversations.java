package az.kaizenshop.support;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.PlainText;
import az.kaizenshop.support.SupportMessageRepository.Unread;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

@Component
class Conversations {

    private static final Sort LATEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));

    private final SupportConversationRepository conversations;
    private final SupportMessageRepository messages;
    private final Clock clock;

    Conversations(SupportConversationRepository conversations, SupportMessageRepository messages, Clock clock) {
        this.conversations = conversations;
        this.messages = messages;
        this.clock = clock;
    }

    static ApiException missing() {
        return ApiException.notFound("Conversation not found");
    }

    static String textOf(String raw) {
        String text = PlainText.clean(raw);
        if (text.isEmpty()) {
            throw ApiException.invalid("text", "Write a message");
        }
        return text;
    }

    SupportMessage add(SupportConversation conversation, MessageAuthor author, UUID authorId, String text) {
        conversation.setLastMessageText(PlainText.preview(text, SupportConversation.PREVIEW_LENGTH));
        conversation.setLastMessageAuthor(author);
        conversation.setLastMessageAt(Instant.now(clock));
        conversations.saveAndFlush(conversation);
        SupportMessage message = new SupportMessage();
        message.setConversationId(conversation.getId());
        message.setAuthor(author);
        message.setAuthorId(authorId);
        message.setText(text);
        return messages.saveAndFlush(message);
    }

    Page<SupportMessage> messages(UUID conversationId, Integer page, Integer size) {
        return messages.findByConversationId(conversationId, PageResponse.request(page, size, LATEST));
    }

    Instant sentAt(UUID conversationId, UUID messageId) {
        return messages.findByIdAndConversationId(messageId, conversationId)
                .map(SupportMessage::getCreatedAt)
                .orElseThrow(() -> ApiException.notFound("Message not found"));
    }

    static Instant later(Instant current, Instant candidate) {
        return current == null || candidate.isAfter(current) ? candidate : current;
    }

    static Map<UUID, Long> counts(List<Unread> found) {
        return found.stream().collect(Collectors.toMap(Unread::conversationId, Unread::count));
    }

    static Set<UUID> ids(Page<SupportConversation> found) {
        return found.stream().map(SupportConversation::getId).collect(Collectors.toSet());
    }
}
