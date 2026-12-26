package az.kaizenshop.security;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.config.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final String SESSION = "sid";
    private static final int MIN_SECRET_BYTES = 32;

    private final SecretKey key;
    private final AppProperties.Jwt properties;
    private final Clock clock;

    public JwtService(AppProperties appProperties, Clock clock) {
        String secret = appProperties.jwt().secret();
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 bytes");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.properties = appProperties.jwt();
        this.clock = clock;
    }

    public IssuedToken issueAccess(UUID userId, UUID sessionId) {
        return issue(
                userId, sessionId, UUID.randomUUID(), TokenType.ACCESS, clock.instant().plus(properties.accessTtl()));
    }

    public IssuedToken issueRefresh(UUID userId, UUID sessionId, UUID refreshId, Instant expiresAt) {
        return issue(userId, sessionId, refreshId, TokenType.REFRESH, expiresAt);
    }

    public Duration accessTtl() {
        return properties.accessTtl();
    }

    public TokenClaims parse(String token) {
        try {
            Claims claims = Jwts.parser()
                    .clock(() -> Date.from(clock.instant()))
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            return new TokenClaims(
                    UUID.fromString(claims.getSubject()),
                    UUID.fromString(claims.get(SESSION, String.class)),
                    UUID.fromString(claims.getId()),
                    TokenType.valueOf(claims.get("type", String.class)),
                    claims.getExpiration().toInstant());
        } catch (JwtException | IllegalArgumentException | NullPointerException e) {
            throw ApiException.unauthorized("Invalid or expired token");
        }
    }

    private IssuedToken issue(UUID userId, UUID sessionId, UUID tokenId, TokenType type, Instant expiresAt) {
        String token = Jwts.builder()
                .id(tokenId.toString())
                .subject(userId.toString())
                .claim(SESSION, sessionId.toString())
                .claim("type", type.name())
                .issuedAt(Date.from(clock.instant()))
                .expiration(Date.from(expiresAt))
                .signWith(key)
                .compact();
        return new IssuedToken(token, expiresAt);
    }
}
