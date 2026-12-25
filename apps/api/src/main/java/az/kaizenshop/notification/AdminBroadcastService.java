package az.kaizenshop.notification;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.notification.BroadcastDeliveryRepository.StatusCount;
import az.kaizenshop.notification.BroadcastDtos.AdminBroadcast;
import az.kaizenshop.notification.BroadcastDtos.Audience;
import az.kaizenshop.notification.BroadcastDtos.BroadcastRequest;
import az.kaizenshop.notification.BroadcastDtos.DeliveryCounts;
import jakarta.persistence.criteria.Predicate;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminBroadcastService {

    static final int MAX_SMS_LENGTH = 300;
    private static final String ENTITY = "Broadcast";
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"));
    private static final Map<String, String> COLUMNS = Map.of(
            "created", "createdAt", "started", "startedAt", "status", "status", "channel", "channel", "title", "title.az");

    private final BroadcastRepository broadcasts;
    private final BroadcastDeliveryRepository deliveries;
    private final NotificationPreferenceRepository preferences;
    private final CatalogService catalog;
    private final SmsSender sms;
    private final AuditService audit;
    private final Clock clock;

    public AdminBroadcastService(
            BroadcastRepository broadcasts,
            BroadcastDeliveryRepository deliveries,
            NotificationPreferenceRepository preferences,
            CatalogService catalog,
            SmsSender sms,
            AuditService audit,
            Clock clock) {
        this.broadcasts = broadcasts;
        this.deliveries = deliveries;
        this.preferences = preferences;
        this.catalog = catalog;
        this.sms = sms;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminBroadcast> list(
            String query, BroadcastStatus status, BroadcastChannel channel, String sort, Integer page, Integer size) {
        Page<Broadcast> found = broadcasts.findAll(
                matching(query, status, channel),
                PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, NEWEST)));
        Map<UUID, DeliveryCounts> counts =
                counts(found.stream().map(Broadcast::getId).collect(Collectors.toSet()));
        Map<UUID, ProductRef> products = catalog.productRefs(found.stream()
                .map(Broadcast::getProductId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet()));
        return PageResponse.of(found, item -> AdminBroadcast.from(
                item,
                item.getProductId() == null ? null : products.get(item.getProductId()),
                counts.getOrDefault(item.getId(), DeliveryCounts.from(Map.of()))));
    }

    @Transactional(readOnly = true)
    public AdminBroadcast get(UUID id) {
        return row(broadcasts.findById(id).orElseThrow(AdminBroadcastService::missing));
    }

    @Transactional(readOnly = true)
    public Audience audience() {
        return new Audience(
                preferences.countBySmsConsentAtIsNotNull(),
                preferences.countByInAppConsentAtIsNotNull(),
                preferences.countByNewProductsConsentAtIsNotNull(),
                sms.available());
    }

    @Transactional
    public AdminBroadcast create(BroadcastRequest request) {
        Broadcast broadcast = new Broadcast();
        apply(broadcast, request);
        AdminBroadcast after = row(broadcasts.saveAndFlush(broadcast));
        audit.record("BROADCAST_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminBroadcast update(UUID id, BroadcastRequest request) {
        Broadcast broadcast = draft(id);
        AdminBroadcast before = row(broadcast);
        apply(broadcast, request);
        broadcasts.flush();
        AdminBroadcast after = row(broadcast);
        audit.record("BROADCAST_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        Broadcast broadcast = draft(id);
        AdminBroadcast before = row(broadcast);
        broadcasts.delete(broadcast);
        broadcasts.flush();
        audit.record("BROADCAST_DELETE", ENTITY, id, before, null);
    }

    @Transactional
    public AdminBroadcast send(UUID id) {
        Broadcast broadcast = lock(id);
        if (broadcast.getStatus() != BroadcastStatus.DRAFT) {
            return row(broadcast);
        }
        if (broadcast.getChannel() == BroadcastChannel.SMS && !sms.available()) {
            throw ApiException.unavailable("SMS provider is not configured");
        }
        AdminBroadcast before = row(broadcast);
        Instant now = Instant.now(clock);
        broadcast.setStatus(BroadcastStatus.SENDING);
        broadcast.setStartedAt(now);
        broadcasts.flush();
        if (deliveries.addAudience(id, broadcast.topic().name(), now) == 0) {
            throw ApiException.conflict("Nobody has agreed to receive this");
        }
        return recorded("BROADCAST_SEND", broadcast, before);
    }

    @Transactional
    public AdminBroadcast cancel(UUID id) {
        Broadcast broadcast = lock(id);
        if (broadcast.getStatus() != BroadcastStatus.SENDING) {
            throw ApiException.conflict("Only a broadcast that is being sent can be stopped");
        }
        AdminBroadcast before = row(broadcast);
        Instant now = Instant.now(clock);
        broadcast.setStatus(BroadcastStatus.CANCELLED);
        broadcast.setFinishedAt(now);
        broadcasts.flush();
        deliveries.skipPending(id, now);
        return recorded("BROADCAST_CANCEL", broadcast, before);
    }

    @Transactional
    public AdminBroadcast retry(UUID id) {
        Broadcast broadcast = lock(id);
        if (broadcast.getStatus() != BroadcastStatus.SENT) {
            throw ApiException.conflict("Only a finished broadcast can be retried");
        }
        AdminBroadcast before = row(broadcast);
        broadcast.setStatus(BroadcastStatus.SENDING);
        broadcast.setFinishedAt(null);
        broadcasts.flush();
        if (deliveries.retryFailed(id, Instant.now(clock)) == 0) {
            throw ApiException.conflict("There is nothing to retry");
        }
        return recorded("BROADCAST_RETRY", broadcast, before);
    }

    private AdminBroadcast recorded(String action, Broadcast broadcast, AdminBroadcast before) {
        AdminBroadcast after = row(broadcast);
        audit.record(action, ENTITY, broadcast.getId(), before, after);
        return after;
    }

    private static void apply(Broadcast broadcast, BroadcastRequest request) {
        LocalizedText text = request.text().toText();
        LocalizedText title = request.title() == null ? LocalizedText.empty() : request.title().toText();
        if (request.channel() == BroadcastChannel.SMS) {
            for (String language : LocalizedText.LANGUAGES) {
                if (text.resolve(language).length() > MAX_SMS_LENGTH) {
                    throw ApiException.invalid("text." + language, "An SMS can have 300 characters at most");
                }
            }
        } else if (title.az().isEmpty()) {
            throw ApiException.invalid("title.az", "Write a title");
        }
        broadcast.setChannel(request.channel());
        broadcast.setTitle(request.channel() == BroadcastChannel.SMS ? LocalizedText.empty() : title);
        broadcast.setText(text);
    }

    private Broadcast draft(UUID id) {
        Broadcast broadcast = lock(id);
        if (broadcast.getStatus() != BroadcastStatus.DRAFT) {
            throw ApiException.conflict("This broadcast was already sent");
        }
        return broadcast;
    }

    private Broadcast lock(UUID id) {
        return broadcasts.lockById(id).orElseThrow(AdminBroadcastService::missing);
    }

    private static ApiException missing() {
        return ApiException.notFound("Broadcast not found");
    }

    private AdminBroadcast row(Broadcast broadcast) {
        UUID id = broadcast.getId();
        UUID productId = broadcast.getProductId();
        return AdminBroadcast.from(
                broadcast,
                productId == null ? null : catalog.productRefs(Set.of(productId)).get(productId),
                counts(Set.of(id)).getOrDefault(id, DeliveryCounts.from(Map.of())));
    }

    private Map<UUID, DeliveryCounts> counts(Set<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        Map<UUID, Map<DeliveryStatus, Long>> grouped = deliveries.countByStatus(ids).stream()
                .collect(Collectors.groupingBy(
                        StatusCount::broadcastId, Collectors.toMap(StatusCount::status, StatusCount::count)));
        return grouped.entrySet().stream()
                .collect(Collectors.toMap(Map.Entry::getKey, entry -> DeliveryCounts.from(entry.getValue())));
    }

    private static Specification<Broadcast> matching(
            String query, BroadcastStatus status, BroadcastChannel channel) {
        return (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (channel != null) {
                predicates.add(cb.equal(root.get("channel"), channel));
            }
            if (query != null && !query.isBlank()) {
                String pattern = SearchText.contains(query);
                List<Predicate> texts = new ArrayList<>();
                for (String language : LocalizedText.LANGUAGES) {
                    texts.add(cb.like(SearchText.folded(cb, root.get("title").get(language)), pattern));
                    texts.add(cb.like(SearchText.folded(cb, root.get("text").get(language)), pattern));
                }
                predicates.add(cb.or(texts.toArray(Predicate[]::new)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
