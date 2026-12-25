package az.kaizenshop.activity;

import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class ActivityDtos {

    private ActivityDtos() {
    }

    public record EventCard(
            UUID id,
            String slug,
            EventKind kind,
            String title,
            String summary,
            String place,
            String accent,
            String imageUrl,
            Instant startsAt,
            Instant endsAt,
            Instant registrationClosesAt,
            Integer capacity,
            Integer remaining,
            RegistrationState registration) {

        static EventCard from(ActivityEvent event, Instant now) {
            return new EventCard(
                    event.getId(),
                    event.getSlug(),
                    event.getKind(),
                    event.getTitle().current(),
                    event.getSummary().current(),
                    event.getPlace().current(),
                    event.getAccent(),
                    event.getImageUrl(),
                    event.getStartsAt(),
                    event.getEndsAt(),
                    event.getRegistrationClosesAt(),
                    event.getCapacity(),
                    event.remaining(),
                    event.registrationAt(now));
        }
    }

    public record EventDetail(EventCard event, String description) {
    }

    public record RegistrationStatus(boolean registered) {
    }

    public record OwnRegistration(UUID id, EventCard event, Instant createdAt) {
    }

    public record GiveawayCard(
            UUID id,
            String slug,
            GiveawayKind kind,
            String title,
            String prize,
            String accent,
            String imageUrl,
            Instant opensAt,
            Instant closesAt,
            Instant drawnAt,
            int winnerCount,
            int entryCount,
            GiveawayPhase phase) {

        static GiveawayCard from(Giveaway giveaway, Instant now) {
            return new GiveawayCard(
                    giveaway.getId(),
                    giveaway.getSlug(),
                    giveaway.getKind(),
                    giveaway.getTitle().current(),
                    giveaway.getPrize().current(),
                    giveaway.getAccent(),
                    giveaway.getImageUrl(),
                    giveaway.getOpensAt(),
                    giveaway.getClosesAt(),
                    giveaway.getDrawnAt(),
                    giveaway.getWinnerCount(),
                    giveaway.getEntryCount(),
                    giveaway.phaseAt(now));
        }
    }

    public record GiveawayDetail(GiveawayCard giveaway, String rules) {
    }

    public record EntryRequest(@Size(max = 1000) String answer) {
    }

    public record EntryStatus(boolean entered, String answer, EntryResult result) {
    }

    public record OwnEntry(UUID id, GiveawayCard giveaway, String answer, EntryResult result, Instant createdAt) {
    }

    public record NewsCard(
            UUID id, String slug, String title, String summary, String accent, String imageUrl, Instant publishedAt) {

        static NewsCard from(NewsPost post) {
            return new NewsCard(
                    post.getId(),
                    post.getSlug(),
                    post.getTitle().current(),
                    post.getSummary().current(),
                    post.getAccent(),
                    post.getImageUrl(),
                    post.getPublishedAt());
        }
    }

    public record NewsDetail(NewsCard post, String body) {
    }
}
