package az.kaizenshop.auth;

import java.time.Instant;
import java.util.UUID;

public record SessionResponse(
        UUID id, String userAgent, String ip, boolean current, Instant createdAt, Instant lastUsedAt) {

    static SessionResponse from(UserSession session, UUID currentId) {
        return new SessionResponse(
                session.getId(),
                session.getUserAgent(),
                session.getIp(),
                session.getId().equals(currentId),
                session.getCreatedAt(),
                session.getLastUsedAt());
    }
}
