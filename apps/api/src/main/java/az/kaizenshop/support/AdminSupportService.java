package az.kaizenshop.support;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.security.Permission;
import az.kaizenshop.support.SupportDtos.AdminConversation;
import az.kaizenshop.support.SupportDtos.AdminMessage;
import az.kaizenshop.user.UserContact;
import az.kaizenshop.user.UserService;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminSupportService {

    private static final String ENTITY = "SupportConversation";
    private static final String ASSIGNED_TO_ME = "me";
    private static final String UNASSIGNED = "none";
    private static final Sort LATEST = Sort.by(Sort.Order.desc("lastMessageAt"));
    private static final Map<String, String> COLUMNS =
            Map.of("updated", "lastMessageAt", "created", "createdAt", "status", "status");

    private record Handling(ConversationStatus status, UUID assigneeId) {

        static Handling of(SupportConversation conversation) {
            return new Handling(conversation.getStatus(), conversation.getAssigneeId());
        }
    }

    private final SupportConversationRepository conversations;
    private final SupportMessageRepository messages;
    private final Conversations threads;
    private final UserService users;
    private final AuditService audit;

    public AdminSupportService(
            SupportConversationRepository conversations,
            SupportMessageRepository messages,
            Conversations threads,
            UserService users,
            AuditService audit) {
        this.conversations = conversations;
        this.messages = messages;
        this.threads = threads;
        this.users = users;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminConversation> list(
            UUID staffId,
            String query,
            ConversationStatus status,
            String assignee,
            boolean unread,
            String sort,
            Integer page,
            Integer size) {
        Page<SupportConversation> found = conversations.findAll(
                matching(staffId, query, status, assignee, unread),
                PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, LATEST)));
        Map<UUID, Long> counts = found.isEmpty()
                ? Map.of()
                : Conversations.counts(messages.unreadByStaff(Conversations.ids(found)));
        Map<UUID, UserContact> people = users.contactsOf(found.stream()
                .flatMap(item -> Stream.of(item.getUserId(), item.getAssigneeId()))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet()));
        return PageResponse.of(
                found, item -> AdminConversation.from(item, people, counts.getOrDefault(item.getId(), 0L)));
    }

    @Transactional(readOnly = true)
    public AdminConversation get(UUID id) {
        return row(conversations.findById(id).orElseThrow(Conversations::missing));
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminMessage> messages(UUID id, Integer page, Integer size) {
        if (!conversations.existsById(id)) {
            throw Conversations.missing();
        }
        Page<SupportMessage> found = threads.messages(id, page, size);
        Map<UUID, UserContact> people =
                users.contactsOf(found.stream().map(SupportMessage::getAuthorId).collect(Collectors.toSet()));
        return PageResponse.of(found, message -> AdminMessage.from(message, people.get(message.getAuthorId())));
    }

    @Transactional(readOnly = true)
    public List<UserContact> staff() {
        return users.staffWith(Permission.SUPPORT);
    }

    @Transactional
    public AdminMessage reply(UUID staffId, UUID id, String raw) {
        String text = Conversations.textOf(raw);
        SupportConversation conversation = lock(id);
        if (conversation.getAssigneeId() == null) {
            conversation.setAssigneeId(staffId);
        }
        conversation.setStatus(ConversationStatus.WAITING);
        SupportMessage message = threads.add(conversation, MessageAuthor.STAFF, staffId, text);
        audit.record("SUPPORT_REPLY", ENTITY, id, null, Map.of("messageId", message.getId()));
        return AdminMessage.from(message, users.contactsOf(Set.of(staffId)).get(staffId));
    }

    @Transactional
    public void markRead(UUID id, UUID messageId) {
        SupportConversation conversation = lock(id);
        conversation.setStaffReadAt(
                Conversations.later(conversation.getStaffReadAt(), threads.sentAt(id, messageId)));
    }

    @Transactional
    public AdminConversation changeStatus(UUID id, ConversationStatus status) {
        return change(id, "SUPPORT_STATUS", conversation -> conversation.setStatus(status));
    }

    @Transactional
    public AdminConversation assign(UUID id, UUID assigneeId) {
        if (assigneeId != null && users.staffWith(Permission.SUPPORT).stream().noneMatch(person -> person.id().equals(assigneeId))) {
            throw ApiException.invalid("assigneeId", "Choose an active staff member");
        }
        return change(id, "SUPPORT_ASSIGN", conversation -> conversation.setAssigneeId(assigneeId));
    }

    private AdminConversation change(UUID id, String action, Consumer<SupportConversation> update) {
        SupportConversation conversation = lock(id);
        Handling before = Handling.of(conversation);
        update.accept(conversation);
        conversations.flush();
        Handling after = Handling.of(conversation);
        if (!after.equals(before)) {
            audit.record(action, ENTITY, id, before, after);
        }
        return row(conversation);
    }

    private SupportConversation lock(UUID id) {
        return conversations.lockById(id).orElseThrow(Conversations::missing);
    }

    private AdminConversation row(SupportConversation conversation) {
        UUID id = conversation.getId();
        Set<UUID> ids = Stream.of(conversation.getUserId(), conversation.getAssigneeId())
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        long unread = Conversations.counts(messages.unreadByStaff(Set.of(id))).getOrDefault(id, 0L);
        return AdminConversation.from(conversation, users.contactsOf(ids), unread);
    }

    private Specification<SupportConversation> matching(
            UUID staffId, String query, ConversationStatus status, String assignee, boolean unread) {
        Set<UUID> customers = query == null || query.isBlank() ? Set.of() : users.idsMatching(query);
        return (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (ASSIGNED_TO_ME.equals(assignee)) {
                predicates.add(cb.equal(root.get("assigneeId"), staffId));
            }
            if (UNASSIGNED.equals(assignee)) {
                predicates.add(cb.isNull(root.get("assigneeId")));
            }
            if (unread) {
                Subquery<Integer> waiting = criteria.subquery(Integer.class);
                Root<SupportMessage> message = waiting.from(SupportMessage.class);
                waiting.select(cb.literal(1))
                        .where(
                                cb.equal(message.get("conversationId"), root.get("id")),
                                cb.equal(message.get("author"), MessageAuthor.CUSTOMER),
                                cb.or(
                                        cb.isNull(root.get("staffReadAt")),
                                        cb.greaterThan(
                                                message.<Instant>get("createdAt"), root.<Instant>get("staffReadAt"))));
                predicates.add(cb.exists(waiting));
            }
            if (query != null && !query.isBlank()) {
                Subquery<Integer> mentioned = criteria.subquery(Integer.class);
                Root<SupportMessage> message = mentioned.from(SupportMessage.class);
                mentioned
                        .select(cb.literal(1))
                        .where(
                                cb.equal(message.get("conversationId"), root.get("id")),
                                cb.like(SearchText.folded(cb, message.get("text")), SearchText.contains(query)));
                Predicate text = cb.exists(mentioned);
                predicates.add(customers.isEmpty() ? text : cb.or(text, root.get("userId").in(customers)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
