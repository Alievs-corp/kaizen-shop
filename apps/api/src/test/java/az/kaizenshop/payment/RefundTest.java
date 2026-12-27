package az.kaizenshop.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.common.Money;
import az.kaizenshop.payment.PaymentProvider.Sent;
import az.kaizenshop.payment.PaymentProvider.State;
import az.kaizenshop.security.Role;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class RefundTest extends PaymentFlowTest {

    private static final int MONTH = -31 * 24;

    @Test
    void aFullRefundEndsTheOrderAndReturnsTheStock() throws Exception {
        UUID order = paid("40.00", 2);
        JsonNode money = refund(order, refund("40.00", null), 201);

        assertThat(money.at("/refunds/0/status").asString()).isEqualTo("DONE");
        assertThat(money.at("/refunds/0/money").asString()).isEqualTo("40.00");
        assertThat(money.at("/refundable/goods").asString()).isEqualTo("0.00");
        assertThat(state(order)).isEqualTo("REFUNDED");
        assertThat(stock(figure)).isEqualTo(5);
        assertThat(provider.refunds()).containsExactly(Money.of("40.00"));
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action = 'ORDER_REFUND'", Integer.class))
                .isEqualTo(1);
        refund(order, refund("0.01", null), 400);
    }

    @Test
    void goodsThatLeftTheShopDoNotReturnToStock() throws Exception {
        UUID zone = zone("5.00", null);
        UUID order = id(place(aysel, delivery(zone, "25.00", Map.of(figure, 1))));
        pay(order);
        move(order, "PREPARING");
        move(order, "SHIPPED");
        refund(order, refund("20.00", null), 201);
        assertThat(state(order)).isEqualTo("REFUNDED");
        assertThat(stock(figure)).isEqualTo(4);

        refund(order, refund(null, "5.01"), 400);
        refund(order, refund(null, "5.00"), 201);
        assertThat(provider.refunds()).containsExactly(Money.of("20.00"), Money.of("5.00"));
    }

    @Test
    void partialRefundsAddUpToTheOrder() throws Exception {
        bonuses(aysel, "10");
        Map<String, Object> request = pickup(branch, "30.00", Map.of(figure, 2));
        request.put("bonuses", "10");
        UUID order = id(place(aysel, request));
        pay(order);
        assertThat(balance(aysel)).isEqualTo("1.50");

        JsonNode money = refund(order, refund("20.00", null), 201);
        assertThat(money.at("/refunds/0/money").asString()).isEqualTo("15.00");
        assertThat(money.at("/refunds/0/bonuses").asString()).isEqualTo("5.00");
        assertThat(money.at("/refundable/goods").asString()).isEqualTo("20.00");
        assertThat(state(order)).isEqualTo("PAID");
        assertThat(balance(aysel)).isEqualTo("5.75");

        refund(order, refund("20.01", null), 400);
        refund(order, refund("20.00", null), 201);
        assertThat(state(order)).isEqualTo("REFUNDED");
        assertThat(balance(aysel)).isEqualTo("10.00");
        assertThat(provider.refunds()).containsExactly(Money.of("15.00"), Money.of("15.00"));
    }

    @Test
    void repeatingARequestRefundsOnce() throws Exception {
        UUID order = paid("40.00", 2);
        Map<String, Object> request = refund("10.00", null);
        String token = bearer(Role.STAFF);
        List<Callable<Integer>> calls = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            calls.add(() -> mvc.perform(body(post(ADMIN + "/" + order + "/refunds"), request)
                            .header("Authorization", token))
                    .andReturn()
                    .getResponse()
                    .getStatus());
        }
        assertThat(together(calls)).allMatch(answer -> answer == 201 || answer == 409);
        refund(order, request, 201);
        assertThat(provider.refunds()).containsExactly(Money.of("10.00"));

        request.put("goods", "11.00");
        refund(order, request, 409);
    }

    @Test
    void differentRefundsAtOnceNeverReturnMoreThanWasPaid() throws Exception {
        UUID order = paid("20.00", 1);
        String token = bearer(Role.STAFF);
        List<Callable<Integer>> calls = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            Map<String, Object> request = refund("15.00", null);
            calls.add(() -> mvc.perform(body(post(ADMIN + "/" + order + "/refunds"), request)
                            .header("Authorization", token))
                    .andReturn()
                    .getResponse()
                    .getStatus());
        }
        assertThat(together(calls)).containsOnlyOnce(201);
        assertThat(provider.refunds()).containsExactly(Money.of("15.00"));
    }

    @Test
    void afterThirtyDaysNoMoneyIsOffered() throws Exception {
        UUID order = paid("20.00", 1);
        assertThat(money(order).at("/refundable/until").isNull()).isFalse();
        shift("payments", "paid_at", payment(order), MONTH);
        assertThat(money(order).at("/refundable/open").asBoolean()).isFalse();
        refund(order, refund("20.00", null), 409);
        assertThat(provider.refunds()).isEmpty();
        assertThat(state(order)).isEqualTo("PAID");
    }

    @Test
    void aRefusedRefundChangesNothingElse() throws Exception {
        bonuses(aysel, "1");
        UUID order = paid("20.00", 1);
        provider.answerRefunds(() -> Sent.refused("Refund time expired."));
        JsonNode money = refund(order, refund("20.00", null), 201);

        assertThat(money.at("/refunds/0/status").asString()).isEqualTo("FAILED");
        assertThat(money.at("/refunds/0/problem").asString()).contains("Refund time expired.");
        assertThat(money.at("/refundable/goods").asString()).isEqualTo("20.00");
        assertThat(state(order)).isEqualTo("PAID");
        assertThat(balance(aysel)).isEqualTo("2.00");

        provider.answerRefunds(Sent::done);
        refund(order, refund("20.00", null), 201);
        assertThat(state(order)).isEqualTo("REFUNDED");
    }

    @Test
    void anUnconfirmedRefundIsNeverSentTwice() throws Exception {
        UUID order = paid("20.00", 1);
        provider.answerRefunds(() -> Sent.unconfirmed("Timeout"));
        JsonNode money = refund(order, refund("20.00", null), 201);
        assertThat(money.at("/refunds/0/status").asString()).isEqualTo("SENDING");
        assertThat(state(order)).isEqualTo("PAID");
        refund(order, refund("20.00", null), 409);

        UUID refund = id(money.at("/refunds/0"));
        provider.becomes(reference(order), State.REFUNDED);
        refunds.reconcile();
        assertThat(state(order)).isEqualTo("PAID");
        shift("payment_refunds", "next_check_at", refund, -1);
        refunds.reconcile();
        assertThat(state(order)).isEqualTo("REFUNDED");
        assertThat(provider.refunds()).hasSize(1);
    }

    @Test
    void anUnconfirmedRefundThatNeverArrivedCanBeRepeated() throws Exception {
        UUID order = paid("20.00", 1);
        provider.answerRefunds(() -> Sent.unconfirmed("Timeout"));
        UUID refund = id(refund(order, refund("20.00", null), 201).at("/refunds/0"));
        shift("payment_refunds", "next_check_at", refund, -1);
        refunds.reconcile();
        assertThat(money(order).at("/refunds/0/status").asString()).isEqualTo("FAILED");

        provider.answerRefunds(Sent::done);
        refund(order, refund("20.00", null), 201);
        assertThat(state(order)).isEqualTo("REFUNDED");
    }

    @Test
    void aSecondPartialRefundIsNotGuessed() throws Exception {
        UUID order = paid("20.00", 1);
        refund(order, refund("5.00", null), 201);
        provider.becomes(reference(order), State.PARTIALLY_REFUNDED);
        provider.answerRefunds(() -> Sent.unconfirmed("Timeout"));
        UUID second = id(refund(order, refund("5.00", null), 201).at("/refunds/0"));
        shift("payment_refunds", "next_check_at", second, -1);
        refunds.reconcile();
        assertThat(money(order).at("/refunds/0/status").asString()).isEqualTo("SENDING");

        provider.becomes(reference(order), State.PARTIALLY_REFUNDED, Money.of("10.00"));
        shift("payment_refunds", "next_check_at", second, -1);
        refunds.reconcile();
        assertThat(money(order).at("/refunds/0/status").asString()).isEqualTo("DONE");
        assertThat(money(order).at("/refundable/goods").asString()).isEqualTo("10.00");
    }

    @Test
    void anOrderPaidWithBonusesReturnsOnlyBonuses() throws Exception {
        bonuses(aysel, "20");
        Map<String, Object> request = pickup(branch, "0.00", Map.of(figure, 1));
        request.put("bonuses", "20");
        UUID order = id(place(aysel, request));
        refund(order, refund("20.00", null), 201);
        assertThat(state(order)).isEqualTo("REFUNDED");
        assertThat(balance(aysel)).isEqualTo("20.00");
        assertThat(provider.refunds()).isEmpty();
    }

    @Test
    void onlyStaffRefundAndOnlyPaidOrders() throws Exception {
        UUID order = placed("20.00", 1);
        refund(order, refund("20.00", null), 409);
        pay(order);
        refund(order, refund(null, null), 400);
        refund(order, refund("-1", null), 400);
        refund(order, refund("1.001", null), 400);
        mvc.perform(by(aysel, body(post(ADMIN + "/" + order + "/refunds"), refund("20.00", null))))
                .andExpect(status().isForbidden());
        mvc.perform(by(aysel, get(ADMIN + "/" + order + "/payments"))).andExpect(status().isForbidden());
        refund(UUID.randomUUID(), refund("20.00", null), 404);
        assertThat(provider.refunds()).isEmpty();
    }

    private void move(UUID order, String next) throws Exception {
        mvc.perform(as(Role.STAFF, body(patch(ADMIN + "/" + order + "/status"), Map.of("status", next))))
                .andExpect(status().isOk());
    }
}
