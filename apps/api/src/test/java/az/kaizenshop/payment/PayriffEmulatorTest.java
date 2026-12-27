package az.kaizenshop.payment;

import static org.assertj.core.api.Assertions.assertThat;

import az.kaizenshop.config.AppProperties;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import tools.jackson.databind.JsonNode;

@EnabledIfEnvironmentVariable(named = "PAYRIFF_EMULATOR_URL", matches = "http.+")
class PayriffEmulatorTest extends PaymentFlowTest {

    private static final String EMULATOR = System.getenv("PAYRIFF_EMULATOR_URL");

    private final HttpClient http =
            HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

    @BeforeEach
    void connect() throws Exception {
        control("/reset", "{}");
        provider.delegateTo(new PayriffClient(
                new AppProperties.Payments(
                        EMULATOR + "/api/v3",
                        "emulator-secret-key",
                        "http://localhost:3000",
                        Duration.ofSeconds(10),
                        Duration.ofDays(30)),
                json));
    }

    @Test
    void paysAndRefundsInParts() throws Exception {
        UUID order = placed("40.00", 2);
        assertThat(start(order)).contains("/pay/" + reference(order));
        callback(payment(order), 200);
        assertThat(state(order)).isEqualTo("PENDING_PAYMENT");

        control("/orders/" + reference(order) + "/pay", "{}");
        callback(payment(order), 200);
        callback(payment(order), 200);
        assertThat(state(order)).isEqualTo("PAID");

        assertThat(refund(order, refund("10.50", null), 201).at("/refunds/0/status").asString()).isEqualTo("DONE");
        refund(order, refund("29.50", null), 201);
        assertThat(state(order)).isEqualTo("REFUNDED");
        assertThat(control("/orders/" + reference(order) + "/callback", "{}").at("/payload/body/payload/paymentStatus")
                        .asString())
                .isEqualTo("REFUNDED");
    }

    @Test
    void aDeclinedCardCanBeReplaced() throws Exception {
        UUID order = placed("20.00", 1);
        start(order);
        control("/orders/" + reference(order) + "/pay", "{\"pan\":\"4000000000000002\"}");
        callback(payment(order), 200);
        assertThat(paymentStatus(payment(order))).isEqualTo("FAILED");
        start(order);
        control("/orders/" + reference(order) + "/pay", "{}");
        callback(payment(order), 200);
        assertThat(state(order)).isEqualTo("PAID");
    }

    @Test
    void anOutageDoesNotLoseAPayment() throws Exception {
        UUID order = placed("20.00", 1);
        start(order);
        control("/orders/" + reference(order) + "/pay", "{}");
        control(
                "/faults",
                "{\"path\":\"/api/v3/orders\",\"status\":502,\"raw\":\"<html>Bad Gateway</html>\",\"times\":1}");
        callback(payment(order), 503);
        assertThat(state(order)).isEqualTo("PENDING_PAYMENT");
        shift("payments", "next_check_at", payment(order), -1);
        payments.reconcile();
        assertThat(state(order)).isEqualTo("PAID");
    }

    @Test
    void aFailingRefundIsSettledByReadingThePayment() throws Exception {
        UUID order = placed("20.00", 1);
        start(order);
        control("/orders/" + reference(order) + "/pay", "{}");
        callback(payment(order), 200);
        control("/faults", "{\"path\":\"/api/v3/refund\",\"status\":503,\"times\":1}");
        JsonNode money = refund(order, refund("20.00", null), 201);
        assertThat(money.at("/refunds/0/status").asString()).isEqualTo("SENDING");
        shift("payment_refunds", "next_check_at", id(money.at("/refunds/0")), -1);
        refunds.reconcile();
        assertThat(money(order).at("/refunds/0/status").asString()).isEqualTo("FAILED");
        refund(order, refund("20.00", null), 201);
        assertThat(state(order)).isEqualTo("REFUNDED");
    }

    @Test
    void payriffRefusesARefundAfterThirtyDays() throws Exception {
        UUID order = placed("20.00", 1);
        start(order);
        control("/orders/" + reference(order) + "/pay", "{}");
        callback(payment(order), 200);
        control("/orders/" + reference(order) + "/age", "{\"days\":31}");
        JsonNode money = refund(order, refund("20.00", null), 201);
        assertThat(money.at("/refunds/0/status").asString()).isEqualTo("FAILED");
        assertThat(money.at("/refunds/0/problem").asString()).contains("Refund time expired");
        assertThat(state(order)).isEqualTo("PAID");
    }

    private JsonNode control(String path, String content) throws Exception {
        HttpResponse<String> response = http.send(
                HttpRequest.newBuilder(URI.create(EMULATOR + "/_emulator" + path))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(content))
                        .build(),
                HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return json.readTree(response.body());
    }
}
