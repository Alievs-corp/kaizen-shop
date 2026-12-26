package az.kaizenshop.auth;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.security.AccountAccess;
import az.kaizenshop.security.AccountGrant;
import az.kaizenshop.user.UserService;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SessionService implements AccountAccess {

    private static final Logger log = LoggerFactory.getLogger(SessionService.class);

    private final UserSessionRepository sessions;
    private final UserService users;
    private final AppProperties.Jwt properties;
    private final Clock clock;

    public SessionService(
            UserSessionRepository sessions, UserService users, AppProperties properties, Clock clock) {
        this.sessions = sessions;
        this.users = users;
        this.properties = properties.jwt();
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<AccountGrant> find(UUID userId, UUID sessionId) {
        return sessions.existsByIdAndUserIdAndExpiresAtAfter(sessionId, userId, clock.instant())
                ? users.grantOf(userId)
                : Optional.empty();
    }

    @Transactional
    public SessionGrant open(UUID userId, ClientInfo client) {
        Instant now = clock.instant();
        sessions.deleteExpired(userId, now);
        UserSession session = new UserSession();
        session.setUserId(userId);
        session.setRefreshId(UUID.randomUUID());
        session.setLastUsedAt(now);
        session.setExpiresAt(now.plus(properties.refreshTtl()));
        session.setUserAgent(client.userAgent());
        session.setIp(client.ip());
        return SessionGrant.from(sessions.save(session));
    }

    @Transactional
    public Optional<SessionGrant> rotate(UUID userId, UUID sessionId, UUID refreshId) {
        Instant now = clock.instant();
        UserSession session = sessions.lockOwn(sessionId, userId).orElse(null);
        if (session == null || !session.getExpiresAt().isAfter(now)) {
            return Optional.empty();
        }
        if (refreshId.equals(session.getRefreshId())) {
            session.setPreviousRefreshId(refreshId);
            session.setRefreshId(UUID.randomUUID());
            session.setRotatedAt(now);
            session.setLastUsedAt(now);
            session.setExpiresAt(now.plus(properties.refreshTtl()));
        } else if (!justReplaced(session, refreshId, now)) {
            log.warn("A replaced refresh token was used again, session {} is closed", sessionId);
            sessions.delete(session);
            return Optional.empty();
        }
        return Optional.of(SessionGrant.from(session));
    }

    @Transactional(readOnly = true)
    public List<SessionResponse> list(UUID userId, UUID currentId) {
        return sessions.findByUserIdAndExpiresAtAfterOrderByLastUsedAtDescIdAsc(userId, clock.instant()).stream()
                .map(session -> SessionResponse.from(session, currentId))
                .toList();
    }

    @Transactional
    public void close(UUID userId, UUID sessionId) {
        if (sessions.deleteOwn(sessionId, userId) == 0) {
            throw ApiException.notFound("Session not found");
        }
    }

    @Transactional
    public void closeIfOpen(UUID userId, UUID sessionId) {
        sessions.deleteOwn(sessionId, userId);
    }

    @Transactional
    public void closeAll(UUID userId) {
        sessions.deleteAllOf(userId);
    }

    private boolean justReplaced(UserSession session, UUID refreshId, Instant now) {
        return refreshId.equals(session.getPreviousRefreshId())
                && now.isBefore(session.getRotatedAt().plus(properties.refreshGrace()));
    }
}
