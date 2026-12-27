package az.kaizenshop.config;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.util.unit.DataSize;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @DefaultValue Jwt jwt,
        @DefaultValue Otp otp,
        @DefaultValue Cors cors,
        @DefaultValue Admin admin,
        @DefaultValue Media media,
        @DefaultValue Sms sms,
        @DefaultValue Orders orders,
        @DefaultValue Payments payments,
        @DefaultValue Certificates certificates) {

    public record Jwt(
            String secret,
            @DefaultValue("1h") Duration accessTtl,
            @DefaultValue("30d") Duration refreshTtl,
            @DefaultValue("30s") Duration refreshGrace) {
    }

    public record Otp(
            @DefaultValue("5m") Duration ttl,
            @DefaultValue("5") int maxAttempts,
            @DefaultValue("3") int maxRequests,
            @DefaultValue("10m") Duration requestWindow,
            @DefaultValue("60s") Duration resendCooldown,
            @DefaultValue("20") int maxAddressRequests,
            @DefaultValue("1h") Duration addressWindow,
            @DefaultValue("6") int length) {
    }

    public record Cors(@DefaultValue("http://localhost:3000") List<String> allowedOrigins) {
    }

    public record Admin(String phone, @DefaultValue("Administrator") String name) {
    }

    public record Media(
            String endpoint,
            @DefaultValue("us-east-1") String region,
            String bucket,
            String accessKey,
            String secretKey,
            String publicUrl,
            @DefaultValue("8MB") DataSize maxFileSize,
            @DefaultValue("24000000") long maxPixels) {

        public boolean configured() {
            return hasText(bucket) && hasText(publicUrl) && hasText(accessKey) && hasText(secretKey);
        }
    }

    public record Sms(
            @DefaultValue("https://api.brevo.com") String baseUrl,
            String apiKey,
            String sender,
            @DefaultValue("15s") Duration timeout) {

        public boolean configured() {
            return hasText(apiKey) && hasText(sender);
        }
    }

    public record Orders(@DefaultValue("30m") Duration reservation, @DefaultValue("3") int maxUnpaid) {
    }

    public record Payments(
            @DefaultValue("https://api.payriff.com/api/v3") String baseUrl,
            String secretKey,
            @DefaultValue("http://localhost:3000") String siteUrl,
            @DefaultValue("20s") Duration timeout,
            @DefaultValue("30d") Duration refundWindow) {

        public boolean configured() {
            return hasText(secretKey);
        }
    }

    public record Certificates(String secret) {

        public boolean configured() {
            return hasText(secret);
        }
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
