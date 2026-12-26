package az.kaizenshop.auth;

import java.time.Instant;
import java.util.UUID;

public record SessionGrant(UUID sessionId, UUID refreshId, Instant expiresAt) {

    static SessionGrant from(UserSession session) {
        return new SessionGrant(session.getId(), session.getRefreshId(), session.getExpiresAt());
    }
}
