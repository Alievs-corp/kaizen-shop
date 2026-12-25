package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.GiveawayDraw;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AdminDraw(
        String seed, int entryCount, String entriesDigest, UUID actorId, Instant createdAt, List<UUID> winners) {

    static AdminDraw from(GiveawayDraw draw, List<UUID> winners) {
        return new AdminDraw(
                draw.getSeed(),
                draw.getEntryCount(),
                draw.getEntriesDigest(),
                draw.getActorId(),
                draw.getCreatedAt(),
                winners);
    }
}
