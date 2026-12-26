package az.kaizenshop.security;

import java.time.Instant;
import java.util.UUID;

public record TokenClaims(UUID userId, UUID sessionId, UUID tokenId, TokenType type, Instant expiresAt) {
}
