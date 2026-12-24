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

    public IssuedToken issueAccess(UUID userId, Role role) {
        return issue(userId, role, TokenType.ACCESS, properties.accessTtl());
    }

    public IssuedToken issueRefresh(UUID userId, Role role) {
        return issue(userId, role, TokenType.REFRESH, properties.refreshTtl());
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
                    Role.valueOf(claims.get("role", String.class)),
                    TokenType.valueOf(claims.get("type", String.class)),
                    claims.getId(),
                    claims.getExpiration().toInstant());
        } catch (JwtException | IllegalArgumentException | NullPointerException e) {
            throw ApiException.unauthorized("Invalid or expired token");
        }
    }

    private IssuedToken issue(UUID userId, Role role, TokenType type, Duration ttl) {
        Instant now = clock.instant();
        Instant expiresAt = now.plus(ttl);
        String jti = UUID.randomUUID().toString();
        String token = Jwts.builder()
                .id(jti)
                .subject(userId.toString())
                .claim("role", role.name())
                .claim("type", type.name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiresAt))
                .signWith(key)
                .compact();
        return new IssuedToken(token, jti, expiresAt);
    }
}
