package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.ActivityEvent;
import az.kaizenshop.activity.ActivityEventRepository;
import az.kaizenshop.activity.EventRegistration;
import az.kaizenshop.activity.EventRegistrationRepository;
import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.user.UserContact;
import az.kaizenshop.user.UserService;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminEventService {

    private static final String ENTITY = "ActivityEvent";

    private final ActivityEventRepository events;
    private final EventRegistrationRepository registrations;
    private final UserService users;
    private final AuditService audit;

    public AdminEventService(
            ActivityEventRepository events,
            EventRegistrationRepository registrations,
            UserService users,
            AuditService audit) {
        this.events = events;
        this.registrations = registrations;
        this.users = users;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminEvent> list() {
        return events.findAllByOrderByStartsAtDescSlugAsc().stream()
                .map(AdminEvent::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminParticipant> registrations(UUID id) {
        if (!events.existsById(id)) {
            throw missing();
        }
        List<EventRegistration> found = registrations.findByEventIdOrderByCreatedAtAscIdAsc(id);
        Map<UUID, UserContact> contacts =
                users.contactsOf(found.stream().map(EventRegistration::getUserId).toList());
        return found.stream()
                .map(registration -> AdminParticipant.from(registration, contacts.get(registration.getUserId())))
                .toList();
    }

    @Transactional
    public AdminEvent create(AdminEventRequest request) {
        ActivityEvent event = new ActivityEvent();
        apply(event, request);
        AdminEvent after = AdminEvent.from(events.saveAndFlush(event));
        audit.record("EVENT_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminEvent update(UUID id, AdminEventRequest request) {
        ActivityEvent event = lock(id);
        AdminEvent before = AdminEvent.from(event);
        apply(event, request);
        events.flush();
        AdminEvent after = AdminEvent.from(event);
        audit.record("EVENT_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        ActivityEvent event = lock(id);
        if (registrations.existsByEventId(id)) {
            throw ApiException.conflict("Event has registrations");
        }
        AdminEvent before = AdminEvent.from(event);
        events.delete(event);
        events.flush();
        audit.record("EVENT_DELETE", ENTITY, id, before, null);
    }

    private void apply(ActivityEvent event, AdminEventRequest request) {
        if (!request.endsAt().isAfter(request.startsAt())) {
            throw ApiException.invalid("endsAt", "Must be after the start");
        }
        if (request.registrationClosesAt().isAfter(request.startsAt())) {
            throw ApiException.invalid("registrationClosesAt", "Must not be after the start");
        }
        if (request.capacity() != null && request.capacity() < event.getRegisteredCount()) {
            throw ApiException.invalid("capacity", "Must not be below the number registered");
        }
        event.setSlug(ActivityTexts.slugFor(request.slug(), request.title().az(), slug -> taken(slug, event.getId())));
        event.setKind(request.kind());
        event.setTitle(request.title().toText());
        event.setSummary(request.summary().toText());
        event.setDescription(request.description().toText());
        event.setPlace(request.place().toText());
        event.setAccent(request.accent());
        event.setImageUrl(request.imageUrl());
        event.setStartsAt(request.startsAt());
        event.setEndsAt(request.endsAt());
        event.setRegistrationClosesAt(request.registrationClosesAt());
        event.setCapacity(request.capacity());
        event.setActive(request.active());
        event.setCancelled(request.cancelled());
    }

    private boolean taken(String slug, UUID id) {
        return events.findBySlug(slug).filter(other -> !other.getId().equals(id)).isPresent();
    }

    private ActivityEvent lock(UUID id) {
        return events.lockById(id).orElseThrow(AdminEventService::missing);
    }

    private static ApiException missing() {
        return ApiException.notFound("Event not found");
    }
}
