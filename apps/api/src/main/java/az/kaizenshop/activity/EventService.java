package az.kaizenshop.activity;

import az.kaizenshop.activity.ActivityDtos.EventCard;
import az.kaizenshop.activity.ActivityDtos.EventDetail;
import az.kaizenshop.activity.ActivityDtos.OwnRegistration;
import az.kaizenshop.activity.ActivityDtos.RegistrationStatus;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.PageResponse;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EventService {

    private static final Sort SOONEST = Sort.by("startsAt", "id");
    private static final Sort LATEST = Sort.by(Sort.Order.desc("startsAt"), Sort.Order.asc("id"));
    private static final Sort LATEST_EVENT = Sort.by(Sort.Order.desc("event.startsAt"), Sort.Order.asc("id"));

    private final ActivityEventRepository events;
    private final EventRegistrationRepository registrations;
    private final EntityManager entityManager;
    private final Clock clock;

    public EventService(
            ActivityEventRepository events,
            EventRegistrationRepository registrations,
            EntityManager entityManager,
            Clock clock) {
        this.events = events;
        this.registrations = registrations;
        this.entityManager = entityManager;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<EventCard> list(boolean past, Integer page, Integer size) {
        Instant now = clock.instant();
        Page<ActivityEvent> found = past
                ? events.findByActiveTrueAndEndsAtLessThan(now, PageResponse.request(page, size, LATEST))
                : events.findByActiveTrueAndEndsAtGreaterThanEqual(now, PageResponse.request(page, size, SOONEST));
        return PageResponse.of(found, event -> EventCard.from(event, now));
    }

    @Transactional(readOnly = true)
    public EventDetail detail(String slug) {
        ActivityEvent event = visible(slug);
        return new EventDetail(
                EventCard.from(event, clock.instant()), event.getDescription().current());
    }

    @Transactional(readOnly = true)
    public RegistrationStatus status(String slug, UUID userId) {
        return new RegistrationStatus(
                registrations.existsByEventIdAndUserId(visible(slug).getId(), userId));
    }

    @Transactional
    public RegistrationStatus register(String slug, UUID userId) {
        ActivityEvent event = lock(slug);
        if (registrations.existsByEventIdAndUserId(event.getId(), userId)) {
            return new RegistrationStatus(true);
        }
        switch (event.registrationAt(clock.instant())) {
            case CANCELLED -> throw ApiException.conflict("Event is cancelled");
            case CLOSED -> throw ApiException.conflict("Registration is closed");
            case FULL -> throw ApiException.conflict("Event is full");
            case OPEN -> {
                EventRegistration registration = new EventRegistration();
                registration.setEvent(event);
                registration.setUserId(userId);
                registrations.save(registration);
                event.setRegisteredCount(event.getRegisteredCount() + 1);
            }
        }
        return new RegistrationStatus(true);
    }

    @Transactional
    public RegistrationStatus unregister(String slug, UUID userId) {
        ActivityEvent event = lock(slug);
        registrations.findByEventIdAndUserId(event.getId(), userId).ifPresent(registration -> {
            if (!clock.instant().isBefore(event.getStartsAt())) {
                throw ApiException.conflict("Event has started");
            }
            registrations.delete(registration);
            event.setRegisteredCount(event.getRegisteredCount() - 1);
        });
        return new RegistrationStatus(false);
    }

    @Transactional(readOnly = true)
    public PageResponse<OwnRegistration> own(UUID userId, Integer page, Integer size) {
        Instant now = clock.instant();
        return PageResponse.of(
                registrations.findByUserIdAndEventActiveTrue(userId, PageResponse.request(page, size, LATEST_EVENT)),
                registration -> new OwnRegistration(
                        registration.getId(),
                        EventCard.from(registration.getEvent(), now),
                        registration.getCreatedAt()));
    }

    private ActivityEvent visible(String slug) {
        return events.findBySlug(slug).filter(ActivityEvent::isActive).orElseThrow(EventService::missing);
    }

    private ActivityEvent lock(String slug) {
        ActivityEvent event = events.lockById(visible(slug).getId()).orElseThrow(EventService::missing);
        entityManager.refresh(event);
        return event;
    }

    private static ApiException missing() {
        return ApiException.notFound("Event not found");
    }
}
