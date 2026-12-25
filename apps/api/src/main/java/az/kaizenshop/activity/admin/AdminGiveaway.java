package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.Giveaway;
import az.kaizenshop.activity.GiveawayKind;
import az.kaizenshop.common.LocalizedText;
import java.time.Instant;
import java.util.UUID;

public record AdminGiveaway(
        UUID id,
        String slug,
        GiveawayKind kind,
        LocalizedText title,
        LocalizedText prize,
        LocalizedText rules,
        String accent,
        String imageUrl,
        Instant opensAt,
        Instant closesAt,
        Instant drawnAt,
        int winnerCount,
        int entryCount,
        boolean active,
        Instant updatedAt) {

    static AdminGiveaway from(Giveaway giveaway) {
        return new AdminGiveaway(
                giveaway.getId(),
                giveaway.getSlug(),
                giveaway.getKind(),
                giveaway.getTitle(),
                giveaway.getPrize(),
                giveaway.getRules(),
                giveaway.getAccent(),
                giveaway.getImageUrl(),
                giveaway.getOpensAt(),
                giveaway.getClosesAt(),
                giveaway.getDrawnAt(),
                giveaway.getWinnerCount(),
                giveaway.getEntryCount(),
                giveaway.isActive(),
                giveaway.getUpdatedAt());
    }
}
