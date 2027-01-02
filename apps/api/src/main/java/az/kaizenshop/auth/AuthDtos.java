package az.kaizenshop.auth;

import az.kaizenshop.user.UserResponse;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record OtpRequest(@NotBlank @Size(max = 30) String phone) {
    }

    public record OtpSent(long resendAfterSeconds) {
    }

    public record OtpVerifyRequest(
            @NotBlank @Size(max = 30) String phone,
            @NotBlank @Pattern(regexp = "\\d{4,8}") String code) {
    }

    public record RegisterRequest(@NotBlank @Size(max = 254) String email, @NotBlank @Size(max = 200) String password) {

        @Override
        public String toString() {
            return "RegisterRequest";
        }
    }

    public record LoginRequest(@NotBlank @Size(max = 254) String email, @NotBlank @Size(max = 200) String password) {

        @Override
        public String toString() {
            return "LoginRequest";
        }
    }

    public record RefreshRequest(@NotBlank String refreshToken) {
    }

    public record LogoutRequest(String refreshToken) {
    }

    public record AuthResponse(
            String accessToken, String refreshToken, String tokenType, long expiresIn, UserResponse user) {
    }
}
