package az.kaizenshop.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.RateLimiter;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.support.InMemoryCacheStore;
import az.kaizenshop.support.MutableClock;
import az.kaizenshop.support.RecordingOtpSender;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.util.unit.DataSize;

class OtpServiceTest {

    private static final String PHONE = "+994501112233";

    private final MutableClock clock = new MutableClock(Instant.parse("2026-01-01T10:00:00Z"));
    private final InMemoryCacheStore cache = new InMemoryCacheStore(clock);
    private final RecordingOtpSender sender = new RecordingOtpSender();
    private final OtpService otp = new OtpService(cache, new RateLimiter(cache), sender, properties());

    private static AppProperties properties() {
        return new AppProperties(
                new AppProperties.Jwt(
                        "test-only-secret-test-only-secret-0123456789", Duration.ofHours(1), Duration.ofDays(30)),
                new AppProperties.Otp(Duration.ofMinutes(5), 3, 3, Duration.ofMinutes(10), 6),
                new AppProperties.Cors(List.of()),
                new AppProperties.Admin(null, "Administrator"),
                new AppProperties.Media(null, "us-east-1", null, null, null, null, DataSize.ofMegabytes(8), 1),
                new AppProperties.Sms(null, null, null, Duration.ofSeconds(1)));
    }

    @Test
    void limitsCodeRequestsPerPhoneUntilTheWindowPasses() {
        otp.request(PHONE);
        otp.request(PHONE);
        otp.request(PHONE);

        assertStatus(() -> otp.request(PHONE), HttpStatus.TOO_MANY_REQUESTS);
        otp.request("+994559998877");

        clock.advance(Duration.ofMinutes(10).plusSeconds(1));
        otp.request(PHONE);
        assertThat(sender.codeFor(PHONE)).matches("\\d{6}");
    }

    @Test
    void acceptsACodeOnlyOnce() {
        otp.request(PHONE);
        String code = sender.codeFor(PHONE);

        otp.verify(PHONE, code);

        assertStatus(() -> otp.verify(PHONE, code), HttpStatus.BAD_REQUEST);
    }

    @Test
    void doesNotKeepTheCodeInPlainText() {
        otp.request(PHONE);

        assertThat(cache.get("otp:code:" + PHONE)).hasValueSatisfying(stored -> assertThat(stored)
                .isNotEqualTo(sender.codeFor(PHONE))
                .hasSize(64));
    }

    @Test
    void locksTheCodeAfterTooManyWrongAttempts() {
        otp.request(PHONE);
        String code = sender.codeFor(PHONE);
        String wrong = code.equals("000000") ? "111111" : "000000";

        assertStatus(() -> otp.verify(PHONE, wrong), HttpStatus.BAD_REQUEST);
        assertStatus(() -> otp.verify(PHONE, wrong), HttpStatus.BAD_REQUEST);
        assertStatus(() -> otp.verify(PHONE, wrong), HttpStatus.BAD_REQUEST);
        assertStatus(() -> otp.verify(PHONE, code), HttpStatus.TOO_MANY_REQUESTS);
        assertStatus(() -> otp.verify(PHONE, code), HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsAnExpiredCode() {
        otp.request(PHONE);
        String code = sender.codeFor(PHONE);

        clock.advance(Duration.ofMinutes(5).plusSeconds(1));

        assertStatus(() -> otp.verify(PHONE, code), HttpStatus.BAD_REQUEST);
    }

    private static void assertStatus(Runnable action, HttpStatus status) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(status));
    }
}
