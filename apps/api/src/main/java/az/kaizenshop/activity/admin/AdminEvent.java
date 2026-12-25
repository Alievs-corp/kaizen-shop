package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.ActivityEvent;
import az.kaizenshop.activity.EventKind;
import az.kaizenshop.common.LocalizedText;
import java.time.Instant;
import java.util.UUID;

public record AdminEvent(
        UUID id,
        String slug,
        EventKind kind,
        LocalizedText title,
        LocalizedText summary,
        LocalizedText description,
        LocalizedText place,
        String accent,
        String imageUrl,
        Instant startsAt,
        Instant endsAt,
        Instant registrationClosesAt,
        Integer capacity,
        int registeredCount,
        boolean active,
        boolean cancelled,
        Instant updatedAt) {

    static AdminEvent from(ActivityEvent event) {
        return new AdminEvent(
                event.getId(),
                event.getSlug(),
                event.getKind(),
                event.getTitle(),
                event.getSummary(),
                event.getDescription(),
                event.getPlace(),
                event.getAccent(),
                event.getImageUrl(),
                event.getStartsAt(),
                event.getEndsAt(),
                event.getRegistrationClosesAt(),
                event.getCapacity(),
                event.getRegisteredCount(),
                event.isActive(),
                event.isCancelled(),
                event.getUpdatedAt());
    }
}
