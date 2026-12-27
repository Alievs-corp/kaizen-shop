package az.kaizenshop.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.common.Money;
import az.kaizenshop.order.OrderStatus;
import az.kaizenshop.payment.PaymentProvider.Seen;
import az.kaizenshop.payment.PaymentProvider.Sent;
import az.kaizenshop.payment.PaymentProvider.State;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

class PaymentTest extends PaymentFlowTest {

    @Test
    void aShopperPaysForAnOrder() throws Exception {
        UUID order = placed("40.00", 2);
        assertThat(start(order)).isEqualTo("https://pay.test/" + reference(order));

        assertThat(provider.opened()).hasSize(1);
        assertThat(provider.opened().getFirst().amount()).isEqualTo(Money.of("40.00"));
        assertThat(provider.opened().getFirst().callbackUrl())
                .isEqualTo("http://localhost:3000/api/payments/callback/" + payment(order));

        provider.becomes(reference(order), State.PAID);
        assertThat(callback(payment(order), 200).get("orderId").asString()).isEqualTo(order.toString());
        assertThat(state(order)).isEqualTo("PAID");
        assertThat(paymentStatus(payment(order))).isEqualTo("PAID");
        assertThat(stock(figure)).isEqualTo(3);
    }

    @Test
    void aForgedCallbackChangesNothing() throws Exception {
        UUID order = placed("20.00", 1);
        start(order);
        String forged = "{\"code\":\"00000\",\"payload\":{\"orderId\":\"" + reference(order)
                + "\",\"paymentStatus\":\"APPROVED\",\"amount\":20.00}}";
        mvc.perform(post("/payments/" + payment(order) + "/callback")
                        .contentType("application/json")
                        .content(forged))
                .andExpect(status().isOk());
        assertThat(state(order)).isEqualTo("PENDING_PAYMENT");
        assertThat(paymentStatus(payment(order))).isEqualTo("PENDING");
        callback(UUID.randomUUID(), 404);
    }

    @Test
    void repeatedCallbacksPayOnce() throws Exception {
        bonuses(aysel, "1");
        UUID order = placed("20.00", 1);
        start(order);
        provider.becomes(reference(order), State.PAID);
        UUID payment = payment(order);
        List<Integer> answers = together(Collections.nCopies(6, () -> mvc.perform(
                        post("/payments/" + payment + "/callback"))
                .andReturn()
                .getResponse()
                .getStatus()));

        assertThat(answers).containsOnly(200);
        assertThat(order(aysel, order).get("history")).hasSize(2);
        assertThat(balance(aysel)).isEqualTo("2.00");
        assertThat(provider.refunds()).isEmpty();
    }

    @Test
    void aPaymentOfAnotherAmountOrCurrencyIsLeftToStaff() throws Exception {
        for (Seen seen : List.of(
                new Seen(State.PAID, Money.of("0.01"), "AZN", null),
                new Seen(State.PAID, Money.of("20.00"), "USD", null))) {
            UUID order = placed("20.00", 1);
            start(order);
            provider.answers(reference(order), seen);
            callback(payment(order), 200);
            assertThat(state(order)).isEqualTo("PENDING_PAYMENT");
            assertThat(paymentStatus(payment(order))).isEqualTo("REVIEW");
        }
    }

    @Test
    void theJobFindsAPaymentWhoseCallbackNeverCame() throws Exception {
        UUID order = placed("20.00", 1);
        start(order);
        provider.becomes(reference(order), State.PAID);
        payments.reconcile();
        assertThat(state(order)).isEqualTo("PENDING_PAYMENT");

        shift("payments", "next_check_at", payment(order), -1);
        payments.reconcile();
        assertThat(state(order)).isEqualTo("PAID");
    }

    @Test
    void anUnreachableProviderAsksForTheCallbackAgain() throws Exception {
        UUID order = placed("20.00", 1);
        start(order);
        provider.becomes(reference(order), State.PAID);
        provider.reachable(false);
        callback(payment(order), 503);
        shift("payments", "next_check_at", payment(order), -1);
        payments.reconcile();
        assertThat(state(order)).isEqualTo("PENDING_PAYMENT");

        provider.reachable(true);
        callback(payment(order), 200);
        assertThat(state(order)).isEqualTo("PAID");
    }

    @Test
    void anAbandonedPaymentIsNotCheckedForEver() throws Exception {
        UUID order = placed("20.00", 1);
        start(order);
        shift("payments", "created_at", payment(order), -25);
        shift("payments", "next_check_at", payment(order), -1);
        payments.reconcile();
        assertThat(paymentStatus(payment(order))).isEqualTo("FAILED");

        provider.becomes(reference(order), State.PAID);
        callback(payment(order), 200);
        assertThat(state(order)).isEqualTo("PAID");
    }

    @Test
    void openingTwiceUsesOnePaymentAndADeclineAllowsAnother() throws Exception {
        UUID order = placed("20.00", 1);
        String first = start(order);
        assertThat(start(order)).isEqualTo(first);
        assertThat(provider.opened()).hasSize(1);

        provider.becomes(reference(order), State.FAILED);
        assertThat(start(order)).isNotEqualTo(first);
        assertThat(provider.opened()).hasSize(2);
        assertThat(provider.opened().get(0).requestId()).isNotEqualTo(provider.opened().get(1).requestId());
        assertThat(state(order)).isEqualTo("PENDING_PAYMENT");
    }

    @Test
    void openingTogetherCreatesOnePayment() throws Exception {
        UUID order = placed("20.00", 1);
        List<Integer> answers = together(Collections.nCopies(
                4, () -> statusOf(() -> payments.start(aysel.getId(), order))));
        assertThat(answers).contains(200);
        assertThat(answers).allMatch(answer -> answer == 200 || answer == 409);
        assertThat(provider.opened()).hasSize(1);
    }

    @Test
    void aFailedOpeningCanBeTriedAgain() throws Exception {
        UUID order = placed("20.00", 1);
        provider.reachable(false);
        mvc.perform(by(aysel, post(MINE + "/" + order + "/payment"))).andExpect(status().isServiceUnavailable());
        provider.reachable(true);
        start(order);
        assertThat(paymentStatus(payment(order))).isEqualTo("PENDING");
    }

    @Test
    void onlyAnOwnUnpaidOrderCanBePaid() throws Exception {
        UUID order = placed("20.00", 1);
        mvc.perform(by(customer(2), post(MINE + "/" + order + "/payment"))).andExpect(status().isNotFound());
        mvc.perform(post(MINE + "/" + order + "/payment")).andExpect(status().isUnauthorized());
        pay(order);
        mvc.perform(by(aysel, post(MINE + "/" + order + "/payment"))).andExpect(status().isConflict());

        UUID late = placed("20.00", 1);
        shift("orders", "reserved_until", late, -1);
        mvc.perform(by(aysel, post(MINE + "/" + late + "/payment"))).andExpect(status().isConflict());

        provider.unavailable();
        UUID other = placed("20.00", 1);
        mvc.perform(by(aysel, post(MINE + "/" + other + "/payment"))).andExpect(status().isServiceUnavailable());
    }

    @ParameterizedTest
    @EnumSource(names = {"CANCELLED", "EXPIRED"}, value = OrderStatus.class)
    void moneyForAnOrderThatIsGoneIsReturnedOnce(OrderStatus gone) throws Exception {
        UUID order = placed("40.00", 2);
        start(order);
        if (gone == OrderStatus.CANCELLED) {
            mvc.perform(by(aysel, post(MINE + "/" + order + "/cancel"))).andExpect(status().isOk());
        } else {
            shift("orders", "reserved_until", order, -1);
            orders.expireOverdue();
        }
        provider.becomes(reference(order), State.PAID);
        callback(payment(order), 200);
        callback(payment(order), 200);

        assertThat(state(order)).isEqualTo(gone.name());
        assertThat(provider.refunds()).containsExactly(Money.of("40.00"));
        assertThat(paymentStatus(payment(order))).isEqualTo("RETURNED");
        assertThat(money(order).at("/refunds/0/status").asString()).isEqualTo("DONE");
        assertThat(stock(figure)).isEqualTo(5);
    }

    @Test
    void aSecondPaymentForAPaidOrderIsReturned() throws Exception {
        UUID order = placed("20.00", 1);
        start(order);
        UUID first = payment(order);
        String firstReference = reference(order);
        provider.becomes(firstReference, State.FAILED);
        callback(first, 200);
        pay(order);
        provider.becomes(firstReference, State.PAID);
        callback(first, 200);

        assertThat(state(order)).isEqualTo("PAID");
        assertThat(paymentStatus(first)).isEqualTo("RETURNED");
        assertThat(provider.refunds()).containsExactly(Money.of("20.00"));
    }

    @Test
    void aReturnThatCouldNotBeSentIsTriedAgain() throws Exception {
        UUID order = placed("20.00", 1);
        start(order);
        mvc.perform(by(aysel, post(MINE + "/" + order + "/cancel"))).andExpect(status().isOk());
        provider.becomes(reference(order), State.PAID);
        provider.answerRefunds(() -> Sent.notSent("Unreachable"));
        callback(payment(order), 200);
        assertThat(money(order).at("/refunds/0/status").asString()).isEqualTo("PENDING");

        provider.answerRefunds(Sent::done);
        UUID refund = id(money(order).at("/refunds/0"));
        shift("payment_refunds", "next_check_at", refund, -1);
        refunds.reconcile();
        refunds.reconcile();
        assertThat(money(order).at("/refunds/0/status").asString()).isEqualTo("DONE");
        assertThat(provider.refunds()).hasSize(2);
    }

    @Test
    void anOrderWithNothingLeftToPayNeedsNoPayment() throws Exception {
        bonuses(aysel, "20");
        Map<String, Object> request = pickup(branch, "0.00", Map.of(figure, 1));
        request.put("bonuses", "20");
        UUID order = id(place(aysel, request));
        assertThat(state(order)).isEqualTo("PAID");
        mvc.perform(by(aysel, post(MINE + "/" + order + "/payment"))).andExpect(status().isConflict());
        assertThat(provider.opened()).isEmpty();
    }
}
