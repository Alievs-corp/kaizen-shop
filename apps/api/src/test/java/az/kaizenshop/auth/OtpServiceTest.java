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
    private static final String ADDRESS = "203.0.113.7";

    private final MutableClock clock = new MutableClock(Instant.parse("2026-01-01T10:00:00Z"));
    private final InMemoryCacheStore cache = new InMemoryCacheStore(clock);
    private final RecordingOtpSender sender = new RecordingOtpSender();
    private final OtpService otp = new OtpService(cache, new RateLimiter(cache), sender, properties());

    private static AppProperties properties() {
        return new AppProperties(
                new AppProperties.Jwt(
                        "test-only-secret-test-only-secret-0123456789", Duration.ofHours(1), Duration.ofDays(30), Duration.ofSeconds(30)),
                new AppProperties.Otp(Duration.ofMinutes(5), 3, 3, Duration.ofMinutes(10),
                        Duration.ofSeconds(60),
                        6,
                        Duration.ofHours(1),
                        6),
                new AppProperties.Cors(List.of()),
                new AppProperties.Admin(null, "Administrator"),
                new AppProperties.Media(null, "us-east-1", null, null, null, null, DataSize.ofMegabytes(8), 1),
                new AppProperties.Sms(null, null, null, Duration.ofSeconds(1)),
                new AppProperties.Orders(Duration.ofMinutes(30), 3),
                null,
                null);
    }

    @Test
    void limitsCodeRequestsPerPhoneUntilTheWindowPasses() {
        request(PHONE);
        request(PHONE);
        request(PHONE);

        assertStatus(() -> request(PHONE), HttpStatus.TOO_MANY_REQUESTS);
        request("+994559998877");

        clock.advance(Duration.ofMinutes(10).plusSeconds(1));
        request(PHONE);
        assertThat(sender.codeFor(PHONE)).matches("\\d{6}");
    }

    @Test
    void acceptsACodeOnlyOnce() {
        request(PHONE);
        String code = sender.codeFor(PHONE);

        otp.verify(PHONE, code);

        assertStatus(() -> otp.verify(PHONE, code), HttpStatus.BAD_REQUEST);
    }

    @Test
    void doesNotKeepTheCodeInPlainText() {
        request(PHONE);

        assertThat(cache.get("otp:code:" + PHONE)).hasValueSatisfying(stored -> assertThat(stored)
                .isNotEqualTo(sender.codeFor(PHONE))
                .hasSize(64));
    }

    @Test
    void locksTheCodeAfterTooManyWrongAttempts() {
        request(PHONE);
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
        request(PHONE);
        String code = sender.codeFor(PHONE);

        clock.advance(Duration.ofMinutes(5).plusSeconds(1));

        assertStatus(() -> otp.verify(PHONE, code), HttpStatus.BAD_REQUEST);
    }

    @Test
    void makesThePhoneWaitBeforeAnotherCode() {
        assertThat(otp.request(PHONE, ADDRESS)).isEqualTo(Duration.ofSeconds(60));
        String first = sender.codeFor(PHONE);

        assertStatus(() -> otp.request(PHONE, ADDRESS), HttpStatus.TOO_MANY_REQUESTS);
        assertThat(sender.codeFor(PHONE)).isEqualTo(first);

        clock.advance(Duration.ofSeconds(61));
        otp.request(PHONE, ADDRESS);
    }

    @Test
    void limitsOneAddressAcrossPhones() {
        for (int i = 0; i < 6; i++) {
            otp.request("+99455000000" + i, ADDRESS);
        }

        assertStatus(() -> otp.request(PHONE, ADDRESS), HttpStatus.TOO_MANY_REQUESTS);
        assertThat(sender.codeFor(PHONE)).isNull();
        otp.request(PHONE, "203.0.113.8");

        clock.advance(Duration.ofHours(1).plusSeconds(1));
        otp.request(PHONE, ADDRESS);
    }

    @Test
    void countsAnIpv6NetworkAsOneAddress() {
        for (int i = 0; i < 6; i++) {
            otp.request("+99455000000" + i, "2001:db8:1:2::" + (i + 1));
        }

        assertStatus(() -> otp.request(PHONE, "2001:db8:1:2:ffff::9"), HttpStatus.TOO_MANY_REQUESTS);
        otp.request(PHONE, "2001:db8:1:3::1");
    }

    @Test
    void aFailedMessageLeavesNoCodeAndNoWait() {
        OtpService failing = new OtpService(
                cache,
                new RateLimiter(cache),
                (phone, code) -> {
                    throw ApiException.unavailable("down");
                },
                properties());

        assertStatus(() -> failing.request(PHONE, ADDRESS), HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(cache.get("otp:code:" + PHONE)).isEmpty();
        otp.request(PHONE, ADDRESS);
    }

    private void request(String phone) {
        cache.delete("otp:cooldown:" + phone);
        otp.request(phone, ADDRESS);
    }

    private static void assertStatus(Runnable action, HttpStatus status) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(status));
    }
}
