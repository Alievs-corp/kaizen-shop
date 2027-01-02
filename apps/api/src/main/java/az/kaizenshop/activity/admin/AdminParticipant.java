package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.EventRegistration;
import az.kaizenshop.activity.GiveawayEntry;
import az.kaizenshop.user.UserContact;
import java.time.Instant;
import java.util.UUID;

public record AdminParticipant(
        UUID id, String name, String phone, String email, String answer, boolean won, Instant createdAt) {

    static AdminParticipant from(EventRegistration registration, UserContact contact) {
        return new AdminParticipant(
                registration.getId(),
                contact.name(),
                contact.phone(),
                contact.email(),
                "",
                false,
                registration.getCreatedAt());
    }

    static AdminParticipant from(GiveawayEntry entry, UserContact contact) {
        return new AdminParticipant(
                entry.getId(),
                contact.name(),
                contact.phone(),
                contact.email(),
                entry.getAnswer(),
                entry.isWon(),
                entry.getCreatedAt());
    }
}
