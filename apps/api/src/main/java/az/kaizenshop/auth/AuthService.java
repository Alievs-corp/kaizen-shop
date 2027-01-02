package az.kaizenshop.auth;

import az.kaizenshop.auth.AuthDtos.AuthResponse;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.security.IssuedToken;
import az.kaizenshop.security.JwtService;
import az.kaizenshop.security.TokenClaims;
import az.kaizenshop.security.TokenType;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserService;
import az.kaizenshop.user.UserStatus;
import java.time.Duration;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private static final String INVALID_TOKEN = "Invalid or expired token";

    private final OtpService otp;
    private final PasswordService passwords;
    private final UserService users;
    private final SessionService sessions;
    private final JwtService jwt;

    public AuthService(
            OtpService otp, PasswordService passwords, UserService users, SessionService sessions, JwtService jwt) {
        this.otp = otp;
        this.passwords = passwords;
        this.users = users;
        this.sessions = sessions;
        this.jwt = jwt;
    }

    public Duration requestOtp(String phone, ClientInfo client) {
        return otp.request(PhoneNumbers.normalize(phone), client.ip());
    }

    public AuthResponse verifyOtp(String phone, String code, String language, ClientInfo client) {
        String normalized = PhoneNumbers.normalize(phone);
        otp.verify(normalized, code);
        User user = users.findOrCreateByPhone(normalized, language);
        requireActive(user);
        return issue(user.getId(), sessions.open(user.getId(), client));
    }

    public AuthResponse register(String email, String password, String language, ClientInfo client) {
        String normalized = EmailAddresses.normalize(email);
        passwords.limitRegistrations(client.ip());
        User user = users.createWithEmail(normalized, passwords.hash(password), language);
        return issue(user.getId(), sessions.open(user.getId(), client));
    }

    public AuthResponse login(String email, String password, ClientInfo client) {
        String normalized = EmailAddresses.normalize(email);
        passwords.limitSignIns(normalized, client.ip());
        User user = users.findByEmail(normalized).orElse(null);
        if (!passwords.matches(password, user == null ? null : user.getPasswordHash())) {
            throw ApiException.unauthorized("Wrong email or password");
        }
        requireActive(user);
        return issue(user.getId(), sessions.open(user.getId(), client));
    }

    public AuthResponse refresh(String refreshToken) {
        TokenClaims claims = jwt.parse(refreshToken);
        if (claims.type() != TokenType.REFRESH) {
            throw ApiException.unauthorized(INVALID_TOKEN);
        }
        requireActive(users.findById(claims.userId()).orElseThrow(() -> ApiException.unauthorized(INVALID_TOKEN)));
        return sessions.rotate(claims.userId(), claims.sessionId(), claims.tokenId())
                .map(grant -> issue(claims.userId(), grant))
                .orElseThrow(() -> ApiException.unauthorized(INVALID_TOKEN));
    }

    public void logout(String accessToken, String refreshToken) {
        closeQuietly(accessToken, TokenType.ACCESS);
        closeQuietly(refreshToken, TokenType.REFRESH);
    }

    private void closeQuietly(String token, TokenType expected) {
        if (token == null || token.isBlank()) {
            return;
        }
        TokenClaims claims;
        try {
            claims = jwt.parse(token);
        } catch (ApiException e) {
            return;
        }
        if (claims.type() == expected) {
            sessions.closeIfOpen(claims.userId(), claims.sessionId());
        }
    }

    private static void requireActive(User user) {
        if (user.getStatus() == UserStatus.BLOCKED) {
            throw ApiException.forbidden("Account is blocked");
        }
    }

    private AuthResponse issue(UUID userId, SessionGrant grant) {
        IssuedToken access = jwt.issueAccess(userId, grant.sessionId());
        IssuedToken refresh = jwt.issueRefresh(userId, grant.sessionId(), grant.refreshId(), grant.expiresAt());
        return new AuthResponse(
                access.token(), refresh.token(), "Bearer", jwt.accessTtl().toSeconds(), users.profile(userId));
    }
}
