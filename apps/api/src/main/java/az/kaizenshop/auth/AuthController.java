package az.kaizenshop.auth;

import az.kaizenshop.auth.AuthDtos.AuthResponse;
import az.kaizenshop.auth.AuthDtos.LoginRequest;
import az.kaizenshop.auth.AuthDtos.LogoutRequest;
import az.kaizenshop.auth.AuthDtos.OtpRequest;
import az.kaizenshop.auth.AuthDtos.OtpSent;
import az.kaizenshop.auth.AuthDtos.OtpVerifyRequest;
import az.kaizenshop.auth.AuthDtos.RefreshRequest;
import az.kaizenshop.auth.AuthDtos.RegisterRequest;
import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.security.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.Locale;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/otp/request")
    public ApiResponse<OtpSent> requestOtp(@Valid @RequestBody OtpRequest request, HttpServletRequest http) {
        Duration cooldown = auth.requestOtp(request.phone(), ClientInfo.from(http));
        return ApiResponse.ok("Code sent", new OtpSent(cooldown.toSeconds()));
    }

    @PostMapping("/otp/verify")
    public ApiResponse<AuthResponse> verifyOtp(
            @Valid @RequestBody OtpVerifyRequest request, Locale locale, HttpServletRequest http) {
        return ApiResponse.ok(
                auth.verifyOtp(request.phone(), request.code(), locale.getLanguage(), ClientInfo.from(http)));
    }

    @PostMapping("/register")
    public ApiResponse<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request, Locale locale, HttpServletRequest http) {
        return ApiResponse.ok(
                auth.register(request.email(), request.password(), locale.getLanguage(), ClientInfo.from(http)));
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return ApiResponse.ok(auth.login(request.email(), request.password(), ClientInfo.from(http)));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthResponse> refresh(@Valid @RequestBody RefreshRequest request) {
        return ApiResponse.ok(auth.refresh(request.refreshToken()));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @RequestHeader(name = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody(required = false) LogoutRequest request) {
        String accessToken = authorization != null && authorization.startsWith(JwtAuthenticationFilter.BEARER)
                ? authorization.substring(JwtAuthenticationFilter.BEARER.length()).trim()
                : null;
        auth.logout(accessToken, request == null ? null : request.refreshToken());
        return ApiResponse.ok("Logged out", null);
    }
}
