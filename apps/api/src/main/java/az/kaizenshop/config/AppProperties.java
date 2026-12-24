package az.kaizenshop.config;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @DefaultValue Jwt jwt,
        @DefaultValue Otp otp,
        @DefaultValue Cors cors,
        @DefaultValue Admin admin) {

    public record Jwt(
            String secret,
            @DefaultValue("1h") Duration accessTtl,
            @DefaultValue("30d") Duration refreshTtl) {
    }

    public record Otp(
            @DefaultValue("5m") Duration ttl,
            @DefaultValue("5") int maxAttempts,
            @DefaultValue("3") int maxRequests,
            @DefaultValue("10m") Duration requestWindow,
            @DefaultValue("6") int length) {
    }

    public record Cors(@DefaultValue("http://localhost:3000") List<String> allowedOrigins) {
    }

    public record Admin(String phone, @DefaultValue("Administrator") String name) {
    }
}
