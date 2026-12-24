package az.kaizenshop.security;

import java.time.Instant;
import java.util.UUID;

public record TokenClaims(UUID userId, Role role, TokenType type, String jti, Instant expiresAt) {
}
