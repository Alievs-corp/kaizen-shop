package az.kaizenshop.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.common.Money;
import az.kaizenshop.payment.PaymentProvider.Seen;
import az.kaizenshop.payment.PaymentProvider.Sent;
import az.kaizenshop.payment.PaymentProvider.State;
import az.kaizenshop.promotion.GiftCertificateService;
import az.kaizenshop.promotion.OfferProblem;
import az.kaizenshop.security.Role;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.JsonNode;

class CertificatePurchaseTest extends PaymentFlowTest {

    private static final String OWN = "/me/certificates";
    private static final String CERTIFICATES = "/admin/certificates";
    private static final String SALES = "/admin/certificate-sales";
    private static final int MONTH = -31 * 24;

    @Autowired
    private GiftCertificateService certificates;

    @BeforeEach
    void openSales() throws Exception {
        sell(12, "20", "50");
    }

    @Test
    void salesStayClosedUntilAnAmountIsSet() throws Exception {
        sell(12);
        JsonNode offer = data(get("/certificates/offer"), 200);
        assertThat(offer.get("amounts").size()).isZero();
        assertThat(offer.get("validMonths").asInt()).isEqualTo(12);
        buy(UUID.randomUUID(), "50", 12, 409);

        JsonNode settings = sell(6, "100", "50");
        assertThat(settings.at("/amounts/0").asString()).isEqualTo("50.00");
        assertThat(settings.get("ready").asBoolean()).isTrue();
        assertThat(data(get("/certificates/offer"), 200).at("/amounts/1").asString())
                .isEqualTo("100.00");
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action = 'CERTIFICATE_SALE_UPDATE'", Integer.class))
                .isEqualTo(3);

        data(as(Role.STAFF, get(SALES)), 200);
        data(as(Role.STAFF, body(put(SALES), terms(6, "50"))), 403);
        data(as(Role.ADMIN, body(put(SALES), terms(6, "50", "50.00"))), 400);
        data(as(Role.ADMIN, body(put(SALES), terms(61, "50"))), 400);
        data(as(Role.ADMIN, body(put(SALES), terms(6, "0"))), 400);
    }

    @Test
    void certificatesNeverExpireUnlessMonthsAreSet() throws Exception {
        jdbc.update("delete from certificate_sale_amounts");
        jdbc.update("delete from certificate_sale_rules");
        assertThat(data(as(Role.STAFF, get(SALES)), 200).get("validMonths").isNull()).isTrue();

        assertThat(sell(null, "50").get("validMonths").isNull()).isTrue();
        JsonNode offer = data(get("/certificates/offer"), 200);
        assertThat(offer.get("validMonths").isNull()).isTrue();
        assertThat(offer.get("expiresAt").isNull()).isTrue();

        buy(UUID.randomUUID(), "50", 12, 409);
        UUID id = UUID.randomUUID();
        String url = buy(id, "50", null, 200).get("url").asString();
        assertThat(buy(id, "50", null, 200).get("url").asString()).isEqualTo(url);
        provider.becomes(lastReference(id), State.PAID);
        callback(lastPayment(id), 200);
        assertThat(own(id).get("status").asString()).isEqualTo("PAID");
        assertThat(own(id).get("expiresAt").isNull()).isTrue();
        assertThat(certificates.check(code(id), BigDecimal.TEN).problem()).isNull();

        sell(1, "50");
        assertThat(own(id).get("expiresAt").isNull()).isTrue();
    }

    @Test
    void aPaidPurchaseGivesItsBuyerOneCodeThatPays() throws Exception {
        UUID id = UUID.randomUUID();
        buy(id, "50", 12, 200);
        assertThat(own(id).get("status").asString()).isEqualTo("PENDING_PAYMENT");
        assertThat(count("gift_certificates")).isZero();
        data(by(aysel, get(OWN + "/" + id + "/code")), 409);
        assertThat(data(by(aysel, get(OWN)), 200).get("totalElements").asInt()).isZero();

        provider.becomes(lastReference(id), State.PAID);
        UUID payment = lastPayment(id);
        together(Collections.nCopies(4, () -> mvc.perform(post("/payments/" + payment + "/callback"))
                .andReturn()
                .getResponse()
                .getStatus()));
        JsonNode answer = callback(payment, 200);
        assertThat(answer.get("certificateId").asString()).isEqualTo(id.toString());
        assertThat(answer.get("orderId").isNull()).isTrue();

        assertThat(count("gift_certificates")).isEqualTo(1);
        assertThat(count("gift_certificate_entries")).isEqualTo(1);
        JsonNode bought = data(by(aysel, get(OWN)), 200).at("/content/0");
        assertThat(bought.get("status").asString()).isEqualTo("PAID");
        assertThat(bought.get("balance").asString()).isEqualTo("50.00");
        assertThat(Instant.parse(bought.get("expiresAt").asString()))
                .isCloseTo(OffsetDateTime.now().plusMonths(12).toInstant(), within(2, ChronoUnit.DAYS));

        String code = code(id);
        assertThat(code).matches("([A-Z2-9]{4}-){3}[A-Z2-9]{4}").endsWith(bought.get("ending").asString());
        assertThat(certificates.check(code, BigDecimal.TEN).problem()).isNull();
        assertThat(jdbc.queryForObject("select sealed_code from certificate_purchases", String.class))
                .doesNotContain(code.replace("-", ""));
        buy(id, "50", 12, 409);
    }

    @Test
    void nobodyElseSeesTheCode() throws Exception {
        UUID id = bought("50");
        String code = code(id);
        data(by(customer(2), get(OWN + "/" + id)), 404);
        data(by(customer(2), get(OWN + "/" + id + "/code")), 404);
        mvc.perform(get(OWN + "/" + id + "/code")).andExpect(status().isUnauthorized());

        String list = data(as(Role.STAFF, get(CERTIFICATES).param("purchased", "true")), 200).toString();
        assertThat(list).contains("\"purchased\":true").doesNotContain(code);
        assertThat(purchase(id).toString()).doesNotContain(code).contains("+994500000001");
        assertThat(data(as(Role.STAFF, get(CERTIFICATES).param("purchased", "false")), 200)
                        .get("totalElements")
                        .asInt())
                .isZero();
    }

    @Test
    void changedTermsDoNotTouchSoldCertificates() throws Exception {
        UUID id = bought("50");
        String expiry = own(id).get("expiresAt").asString();
        sell(1, "30");
        assertThat(own(id).get("expiresAt").asString()).isEqualTo(expiry);
        buy(UUID.randomUUID(), "50", 1, 409);
        buy(UUID.randomUUID(), "30", 12, 409);
        buy(UUID.randomUUID(), "30", 1, 200);
    }

    @Test
    void aRequestBelongsToOnePurchase() throws Exception {
        UUID id = UUID.randomUUID();
        String url = buy(id, "50", 12, 200).get("url").asString();
        assertThat(buy(id, "50", 12, 200).get("url").asString()).isEqualTo(url);
        buy(id, "20", 12, 409);
        data(by(customer(2), body(post(OWN), request(id, "50", 12))), 409);
        assertThat(provider.opened()).hasSize(1);
        assertThat(count("certificate_purchases")).isEqualTo(1);
        mvc.perform(body(post(OWN), request(UUID.randomUUID(), "50", 12))).andExpect(status().isUnauthorized());

        provider.unavailable();
        buy(UUID.randomUUID(), "50", 12, 503);
        assertThat(count("certificate_purchases")).isEqualTo(1);
    }

    @Test
    void aWrongAmountGivesNothing() throws Exception {
        UUID id = UUID.randomUUID();
        buy(id, "50", 12, 200);
        provider.answers(lastReference(id), new Seen(State.PAID, Money.of("5"), Money.CURRENCY, null));
        callback(lastPayment(id), 200);
        assertThat(paymentStatus(lastPayment(id))).isEqualTo("REVIEW");
        assertThat(count("gift_certificates")).isZero();
    }

    @Test
    void aMissingCallbackIsMadeUpFor() throws Exception {
        UUID id = UUID.randomUUID();
        buy(id, "50", 12, 200);
        provider.becomes(lastReference(id), State.PAID);
        shift("payments", "next_check_at", lastPayment(id), -1);
        payments.reconcile();
        assertThat(own(id).get("status").asString()).isEqualTo("PAID");
    }

    @Test
    void aSecondPaymentGoesBackToTheCard() throws Exception {
        UUID id = UUID.randomUUID();
        buy(id, "50", 12, 200);
        UUID first = lastPayment(id);
        String firstReference = lastReference(id);
        jdbc.update("update payments set status = 'FAILED' where id = ?", first);
        buy(id, "50", 12, 200);
        provider.becomes(lastReference(id), State.PAID);
        callback(lastPayment(id), 200);

        jdbc.update("update payments set status = 'PENDING' where id = ?", first);
        provider.becomes(firstReference, State.PAID);
        callback(first, 200);
        assertThat(paymentStatus(first)).isEqualTo("RETURNED");
        assertThat(provider.refunds()).containsExactly(Money.of("50"));
        assertThat(own(id).get("status").asString()).isEqualTo("PAID");
        assertThat(own(id).get("active").asBoolean()).isTrue();
        assertThat(count("gift_certificates")).isEqualTo(1);
    }

    @Test
    void anUnusedCertificateIsRefundedOnceAndStopsPaying() throws Exception {
        UUID id = bought("50");
        String code = code(id);
        assertThat(purchase(id).get("refundable").asBoolean()).isTrue();
        Map<String, Object> request = refundRequest();
        String token = bearer(Role.STAFF);
        assertThat(together(Collections.nCopies(4, () -> mvc.perform(
                                body(post(CERTIFICATES + "/" + id + "/refund"), request).header("Authorization", token))
                        .andReturn()
                        .getResponse()
                        .getStatus())))
                .allMatch(answer -> answer == 201);
        JsonNode after = refund(id, request, 201, Role.STAFF);

        assertThat(after.get("status").asString()).isEqualTo("REFUNDED");
        assertThat(after.get("refundable").asBoolean()).isFalse();
        assertThat(after.at("/refunds/0/status").asString()).isEqualTo("DONE");
        assertThat(provider.refunds()).containsExactly(Money.of("50"));
        assertThat(certificates.check(code, BigDecimal.TEN).problem()).isEqualTo(OfferProblem.UNKNOWN);
        assertThat(own(id).get("balance").asString()).isEqualTo("0.00");
        data(by(aysel, get(OWN + "/" + id + "/code")), 409);
        refund(id, refundRequest(), 409, Role.STAFF);
        activate(id, 409);
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action = 'CERTIFICATE_REFUND'", Integer.class))
                .isEqualTo(1);
    }

    @Test
    void aUsedOldOrSwitchedOffCertificateIsNotRefunded() throws Exception {
        UUID id = bought("50");
        refund(id, refundRequest(), 403, Role.CUSTOMER);
        refund(id, Map.of("requestId", UUID.randomUUID(), "reason", " "), 400, Role.STAFF);
        UUID order = UUID.randomUUID();
        certificates.redeem(aysel.getId(), order, code(id), BigDecimal.ONE);
        assertThat(purchase(id).get("refundable").asBoolean()).isFalse();
        refund(id, refundRequest(), 409, Role.STAFF);

        certificates.release(order);
        assertThat(purchase(id).get("refundable").asBoolean()).isTrue();
        data(as(Role.ADMIN, body(patch(CERTIFICATES + "/" + id + "/status"), Map.of("active", false))), 200);
        refund(id, refundRequest(), 409, Role.STAFF);
        activate(id, 200);
        shift("payments", "paid_at", lastPayment(id), MONTH);
        assertThat(purchase(id).get("refundable").asBoolean()).isFalse();
        refund(id, refundRequest(), 409, Role.STAFF);
        assertThat(provider.refunds()).isEmpty();
    }

    @Test
    void aRefusedRefundLeavesTheCertificateWorking() throws Exception {
        UUID id = bought("50");
        for (Sent answer : List.of(Sent.refused("No"), Sent.notSent("Down"))) {
            provider.answerRefunds(() -> answer);
            JsonNode after = refund(id, refundRequest(), 201, Role.STAFF);
            assertThat(after.get("status").asString()).isEqualTo("PAID");
            assertThat(after.get("refundable").asBoolean()).isTrue();
            assertThat(after.at("/refunds/0/status").asString()).isEqualTo("FAILED");
            assertThat(certificates.check(code(id), BigDecimal.TEN).problem()).isNull();
        }
    }

    @Test
    void anUnconfirmedRefundKeepsTheCertificateOffUntilPayriffAnswers() throws Exception {
        UUID id = bought("50");
        String code = code(id);
        provider.answerRefunds(() -> Sent.unconfirmed("Timeout"));
        assertThat(refund(id, refundRequest(), 201, Role.STAFF).get("status").asString()).isEqualTo("REFUNDING");
        assertThat(certificates.check(code, BigDecimal.TEN).problem()).isEqualTo(OfferProblem.UNKNOWN);
        activate(id, 409);
        refund(id, refundRequest(), 409, Role.STAFF);

        provider.becomes(lastReference(id), State.REFUNDED);
        UUID refund = jdbc.queryForObject("select id from payment_refunds", UUID.class);
        shift("payment_refunds", "next_check_at", refund, -1);
        refunds.reconcile();
        assertThat(purchase(id).get("status").asString()).isEqualTo("REFUNDED");
    }

    @Test
    void aPurchaseIsNotASaleAndEarnsNothing() throws Exception {
        UUID id = bought("50");
        bought("20");
        refund(id, refundRequest(), 201, Role.STAFF);
        JsonNode report = data(as(Role.STAFF, get("/admin/analytics/sales")), 200);
        assertThat(report.get("orders").asInt()).isZero();
        assertThat(report.get("sales").asString()).isEqualTo("0.00");
        assertThat(report.get("refundedGoods").asString()).isEqualTo("0.00");
        assertThat(report.at("/certificates/count").asInt()).isEqualTo(2);
        assertThat(report.at("/certificates/amount").asString()).isEqualTo("70.00");
        assertThat(report.at("/certificates/refunded").asString()).isEqualTo("50.00");
        assertThat(count("bonus_entries")).isZero();
    }

    private UUID bought(String amount) throws Exception {
        UUID id = UUID.randomUUID();
        buy(id, amount, 12, 200);
        provider.becomes(lastReference(id), State.PAID);
        callback(lastPayment(id), 200);
        return id;
    }

    private JsonNode buy(UUID id, String amount, Integer months, int expected) throws Exception {
        return data(by(aysel, body(post(OWN), request(id, amount, months))), expected);
    }

    private JsonNode own(UUID id) throws Exception {
        return data(by(aysel, get(OWN + "/" + id)), 200);
    }

    private String code(UUID id) throws Exception {
        return data(by(aysel, get(OWN + "/" + id + "/code")), 200).get("code").asString();
    }

    private JsonNode purchase(UUID id) throws Exception {
        return data(as(Role.STAFF, get(CERTIFICATES + "/" + id + "/purchase")), 200);
    }

    private JsonNode refund(UUID id, Map<String, Object> request, int expected, Role role) throws Exception {
        return data(as(role, body(post(CERTIFICATES + "/" + id + "/refund"), request)), expected);
    }

    private void activate(UUID id, int expected) throws Exception {
        data(as(Role.ADMIN, body(patch(CERTIFICATES + "/" + id + "/status"), Map.of("active", true))), expected);
    }

    private JsonNode sell(Integer months, String... amounts) throws Exception {
        return data(as(Role.ADMIN, body(put(SALES), terms(months, amounts))), 200);
    }

    private UUID lastPayment(UUID purchase) {
        return jdbc.queryForObject(
                "select id from payments where purchase_id = ? order by created_at desc limit 1", UUID.class, purchase);
    }

    private String lastReference(UUID purchase) {
        return jdbc.queryForObject(
                "select reference from payments where purchase_id = ? order by created_at desc limit 1",
                String.class,
                purchase);
    }

    private static Map<String, Object> terms(Integer months, String... amounts) {
        Map<String, Object> terms = new HashMap<>(Map.of("amounts", List.of(amounts)));
        terms.put("validMonths", months);
        return terms;
    }

    private static Map<String, Object> request(UUID id, String amount, Integer months) {
        Map<String, Object> request = new HashMap<>(Map.of("requestId", id, "amount", amount));
        request.put("validMonths", months);
        return request;
    }

    private static Map<String, Object> refundRequest() {
        return new HashMap<>(Map.of("requestId", UUID.randomUUID(), "reason", "Changed their mind"));
    }
}
