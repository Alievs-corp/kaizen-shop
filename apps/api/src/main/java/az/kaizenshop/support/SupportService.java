package az.kaizenshop.support;

import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.RateLimiter;
import az.kaizenshop.support.SupportDtos.ConversationResponse;
import az.kaizenshop.support.SupportDtos.MessageResponse;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SupportService {

    static final int MAX_MESSAGES = 20;
    static final int MAX_CONVERSATIONS_PER_DAY = 5;
    private static final Duration MESSAGE_WINDOW = Duration.ofMinutes(10);
    private static final Duration DAY = Duration.ofDays(1);
    private static final Sort LATEST = Sort.by(Sort.Order.desc("lastMessageAt"), Sort.Order.asc("id"));

    private final SupportConversationRepository conversations;
    private final SupportMessageRepository messages;
    private final Conversations threads;
    private final RateLimiter rateLimiter;

    public SupportService(
            SupportConversationRepository conversations,
            SupportMessageRepository messages,
            Conversations threads,
            RateLimiter rateLimiter) {
        this.conversations = conversations;
        this.messages = messages;
        this.threads = threads;
        this.rateLimiter = rateLimiter;
    }

    @Transactional(readOnly = true)
    public PageResponse<ConversationResponse> list(UUID userId, Integer page, Integer size) {
        Page<SupportConversation> found =
                conversations.findByUserId(userId, PageResponse.request(page, size, LATEST));
        Map<UUID, Long> unread = found.isEmpty()
                ? Map.of()
                : Conversations.counts(messages.unreadByCustomer(Conversations.ids(found)));
        return PageResponse.of(
                found, item -> ConversationResponse.from(item, unread.getOrDefault(item.getId(), 0L)));
    }

    @Transactional
    public ConversationResponse start(UUID userId, String raw) {
        String text = Conversations.textOf(raw);
        limitMessages(userId);
        rateLimiter.check("support-conversation:" + userId, MAX_CONVERSATIONS_PER_DAY, DAY);
        SupportConversation conversation = new SupportConversation();
        conversation.setUserId(userId);
        threads.add(conversation, MessageAuthor.CUSTOMER, userId, text);
        return ConversationResponse.from(conversation, 0);
    }

    @Transactional(readOnly = true)
    public PageResponse<MessageResponse> messages(UUID userId, UUID id, Integer page, Integer size) {
        conversations.findByIdAndUserId(id, userId).orElseThrow(Conversations::missing);
        return PageResponse.of(threads.messages(id, page, size), MessageResponse::from);
    }

    @Transactional
    public MessageResponse write(UUID userId, UUID id, String raw) {
        String text = Conversations.textOf(raw);
        SupportConversation conversation = own(userId, id);
        limitMessages(userId);
        conversation.setStatus(ConversationStatus.OPEN);
        return MessageResponse.from(threads.add(conversation, MessageAuthor.CUSTOMER, userId, text));
    }

    @Transactional
    public void markRead(UUID userId, UUID id, UUID messageId) {
        SupportConversation conversation = own(userId, id);
        conversation.setCustomerReadAt(
                Conversations.later(conversation.getCustomerReadAt(), threads.sentAt(id, messageId)));
    }

    private void limitMessages(UUID userId) {
        rateLimiter.check("support-message:" + userId, MAX_MESSAGES, MESSAGE_WINDOW);
    }

    private SupportConversation own(UUID userId, UUID id) {
        return conversations.lockById(id)
                .filter(conversation -> conversation.getUserId().equals(userId))
                .orElseThrow(Conversations::missing);
    }
}
