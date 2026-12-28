package az.kaizenshop.promotion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class GiftCertificateTest extends PromotionTest {

    @Autowired
    private GiftCertificateService certificates;

    @Test
    void theCodeIsShownOnceAndOnlyItsHashIsKept() throws Exception {
        String code = certificate("50");
        assertThat(code).matches("([A-Z2-9]{4}-){3}[A-Z2-9]{4}");

        mvc.perform(as(Role.STAFF, get(CERTIFICATES)))
                .andExpect(jsonPath("$.data.content[0].ending").value(code.substring(15)))
                .andExpect(jsonPath("$.data.content[0].balance").value("50.00"))
                .andExpect(content().string(Matchers.not(Matchers.containsString(code))));
        assertThat(jdbc.queryForObject(
                        "select after_json from audit_logs where action = 'CERTIFICATE_ISSUE'", String.class))
                .doesNotContain(code)
                .doesNotContain(code.replace("-", ""));
        assertThat(jdbc.queryForObject("select code_hash from gift_certificates", String.class))
                .hasSize(64);
    }

    @Test
    void theSameRequestIssuesOneCertificate() throws Exception {
        Map<String, Object> request = Map.of("requestId", UUID.randomUUID(), "amount", "50");
        List<Integer> results = together(Collections.nCopies(
                5,
                () -> mvc.perform(as(Role.ADMIN, body(post(CERTIFICATES), request)))
                        .andReturn()
                        .getResponse()
                        .getStatus()));
        assertThat(Collections.frequency(results, 201)).isEqualTo(1);
        assertThat(Collections.frequency(results, 409)).isEqualTo(4);
        assertThat(count("gift_certificates")).isEqualTo(1);
        mvc.perform(as(Role.STAFF, body(post(CERTIFICATES), request))).andExpect(status().isForbidden());
    }

    @Test
    void theBalanceIsSpentInPartsAndNeverTwice() throws Exception {
        String code = certificate("50");
        UUID user = customer(1).getId();

        List<Integer> results =
                together(Collections.nCopies(8, () -> redeem(user, UUID.randomUUID(), code, "20")));

        assertThat(Collections.frequency(results, 200)).isEqualTo(2);
        assertThat(certificates.check(code.toLowerCase(Locale.ROOT), BigDecimal.TEN))
                .isEqualTo(new CertificateOutcome(
                        code.substring(15), new BigDecimal("10.00"), new BigDecimal("10.00"), null));
        assertThat(redeem(user, UUID.randomUUID(), code, "10")).isEqualTo(200);
        assertThat(certificates.check(code, BigDecimal.TEN).problem()).isEqualTo(OfferProblem.EMPTY);
    }

    @Test
    void aFailedOrderReturnsTheMoneyOnce() throws Exception {
        String code = certificate("50");
        UUID user = customer(1).getId();
        UUID order = UUID.randomUUID();
        assertThat(redeem(user, order, code, "20")).isEqualTo(200);
        assertThat(redeem(user, order, code, "20")).isEqualTo(200);
        assertThat(redeem(user, order, code, "30")).isEqualTo(409);

        together(Collections.nCopies(5, () -> statusOf(() -> certificates.release(order))));

        assertThat(certificates.check(code, BigDecimal.TEN).balance()).isEqualByComparingTo("50");
        assertThat(redeem(user, order, code, "20")).isEqualTo(409);
        String id = jdbc.queryForObject("select id from gift_certificates", UUID.class).toString();
        mvc.perform(as(Role.STAFF, get(CERTIFICATES + "/" + id + "/entries")))
                .andExpect(jsonPath("$.data.length()").value(3))
                .andExpect(jsonPath("$.data[1].amount").value("-20.00"))
                .andExpect(jsonPath("$.data[2].balanceAfter").value("50.00"));
    }

    @Test
    void returnedMoneyCanBeSpentForThirtyDays() throws Exception {
        String code = certificate("50");
        UUID user = customer(1).getId();
        UUID id = jdbc.queryForObject("select id from gift_certificates", UUID.class);
        UUID endless = UUID.randomUUID();
        redeem(user, endless, code, "10");
        certificates.release(endless);
        assertThat(expiry()).isNull();

        for (int days : new int[] {5, 90}) {
            UUID order = UUID.randomUUID();
            shift("gift_certificates", "expires_at", id, days * 24);
            redeem(user, order, code, "10");
            if (days == 5) {
                shift("gift_certificates", "expires_at", id, -1);
            }
            certificates.release(order);
            assertThat(expiry()).isCloseTo(in(days == 5 ? 30 * 24 : 90 * 24), within(5, ChronoUnit.MINUTES));
            assertThat(certificates.check(code, BigDecimal.TEN).problem()).isNull();
        }
    }

    @Test
    void switchedOffAndExpiredCertificatesDoNotPay() throws Exception {
        String code = certificate("50");
        UUID id = jdbc.queryForObject("select id from gift_certificates", UUID.class);
        data(as(Role.ADMIN, body(patch(CERTIFICATES + "/" + id + "/status"), Map.of("active", false))), 200);
        assertThat(certificates.check(code, BigDecimal.TEN).problem()).isEqualTo(OfferProblem.UNKNOWN);
        data(as(Role.ADMIN, body(patch(CERTIFICATES + "/" + id + "/status"), Map.of("active", true))), 200);
        shift("gift_certificates", "expires_at", id, -1);
        assertThat(certificates.check(code, BigDecimal.TEN).problem()).isEqualTo(OfferProblem.EXPIRED);
        assertThat(redeem(customer(1).getId(), UUID.randomUUID(), code, "10")).isEqualTo(409);
        assertThat(certificates.check("AAAA-AAAA-AAAA-AAAA", BigDecimal.TEN).problem())
                .isEqualTo(OfferProblem.UNKNOWN);
    }

    @Test
    void theExpiryOfAnIssuedCertificateCanBeChanged() throws Exception {
        String code = certificate("50");
        UUID id = jdbc.queryForObject("select id from gift_certificates", UUID.class);
        Instant later = in(90 * 24).truncatedTo(ChronoUnit.MINUTES);
        Instant sooner = in(24).truncatedTo(ChronoUnit.MINUTES);

        changeExpiry(Role.ADMIN, id, later, 200);
        assertThat(expiry()).isEqualTo(later);
        changeExpiry(Role.ADMIN, id, sooner, 200);
        assertThat(expiry()).isEqualTo(sooner);

        shift("gift_certificates", "expires_at", id, -1);
        assertThat(certificates.check(code, BigDecimal.TEN).problem()).isEqualTo(OfferProblem.EXPIRED);
        changeExpiry(Role.ADMIN, id, in(-1), 400);
        changeExpiry(Role.STAFF, id, later, 403);
        changeExpiry(Role.ADMIN, UUID.randomUUID(), later, 404);
        changeExpiry(Role.ADMIN, id, null, 200);
        assertThat(expiry()).isNull();
        assertThat(certificates.check(code, BigDecimal.TEN).problem()).isNull();
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action = 'CERTIFICATE_EXPIRY'", Integer.class))
                .isEqualTo(3);
    }

    private void changeExpiry(Role role, UUID id, Instant expiresAt, int expected) throws Exception {
        data(
                as(role, body(patch(CERTIFICATES + "/" + id + "/expiry"), Collections.singletonMap("expiresAt", expiresAt))),
                expected);
    }

    private Instant expiry() {
        OffsetDateTime found =
                jdbc.queryForObject("select expires_at from gift_certificates", OffsetDateTime.class);
        return found == null ? null : found.toInstant();
    }

    private int redeem(UUID user, UUID order, String code, String amount) {
        return statusOf(() -> certificates.redeem(user, order, code, new BigDecimal(amount)));
    }
}
