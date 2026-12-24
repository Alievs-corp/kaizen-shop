package az.kaizenshop.auth;

import az.kaizenshop.auth.AuthDtos.AuthResponse;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.security.IssuedToken;
import az.kaizenshop.security.JwtService;
import az.kaizenshop.security.TokenBlacklist;
import az.kaizenshop.security.TokenClaims;
import az.kaizenshop.security.TokenType;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserResponse;
import az.kaizenshop.user.UserService;
import az.kaizenshop.user.UserStatus;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private static final String INVALID_TOKEN = "Invalid or expired token";

    private final OtpService otp;
    private final UserService users;
    private final JwtService jwt;
    private final TokenBlacklist blacklist;

    public AuthService(OtpService otp, UserService users, JwtService jwt, TokenBlacklist blacklist) {
        this.otp = otp;
        this.users = users;
        this.jwt = jwt;
        this.blacklist = blacklist;
    }

    public void requestOtp(String phone) {
        otp.request(PhoneNumbers.normalize(phone));
    }

    public AuthResponse verifyOtp(String phone, String code) {
        String normalized = PhoneNumbers.normalize(phone);
        otp.verify(normalized, code);
        return issue(users.findOrCreateByPhone(normalized));
    }

    public AuthResponse refresh(String refreshToken) {
        TokenClaims claims = jwt.parse(refreshToken);
        if (claims.type() != TokenType.REFRESH) {
            throw ApiException.unauthorized(INVALID_TOKEN);
        }
        User user = users.findById(claims.userId())
                .orElseThrow(() -> ApiException.unauthorized(INVALID_TOKEN));
        if (!blacklist.revoke(claims)) {
            throw ApiException.unauthorized(INVALID_TOKEN);
        }
        return issue(user);
    }

    public void logout(String accessToken, String refreshToken) {
        revokeQuietly(accessToken, TokenType.ACCESS);
        revokeQuietly(refreshToken, TokenType.REFRESH);
    }

    private void revokeQuietly(String token, TokenType expected) {
        if (token == null || token.isBlank()) {
            return;
        }
        try {
            TokenClaims claims = jwt.parse(token);
            if (claims.type() == expected) {
                blacklist.revoke(claims);
            }
        } catch (ApiException e) {
            return;
        }
    }

    private AuthResponse issue(User user) {
        if (user.getStatus() == UserStatus.BLOCKED) {
            throw ApiException.forbidden("Account is blocked");
        }
        IssuedToken access = jwt.issueAccess(user.getId(), user.getRole());
        IssuedToken refresh = jwt.issueRefresh(user.getId(), user.getRole());
        return new AuthResponse(
                access.token(), refresh.token(), "Bearer", jwt.accessTtl().toSeconds(), UserResponse.from(user));
    }
}
