package az.kaizenshop.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.kaizenshop.common.Money;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.payment.PaymentProvider.NewPayment;
import az.kaizenshop.payment.PaymentProvider.Outcome;
import az.kaizenshop.payment.PaymentProvider.Page;
import az.kaizenshop.payment.PaymentProvider.Seen;
import az.kaizenshop.payment.PaymentProvider.State;
import com.sun.net.httpserver.HttpServer;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class PayriffClientTest {

    private static final UUID REQUEST = UUID.randomUUID();
    private static final NewPayment PAYMENT = new NewPayment(
            REQUEST, new BigDecimal("20.50"), "Kaizen Shop 10001", "ru", "https://shop.test/callback");

    private final CountDownLatch finished = new CountDownLatch(1);
    private HttpServer server;
    private volatile String request;
    private volatile String body;
    private volatile String rrn;
    private volatile int status = 200;
    private volatile String answer = "{}";
    private volatile boolean silent;

    @BeforeEach
    void start() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            request = exchange.getRequestMethod() + " " + exchange.getRequestURI() + " "
                    + exchange.getRequestHeaders().getFirst("Authorization");
            rrn = exchange.getRequestHeaders().getFirst("X-REQUEST-RRN");
            body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            if (silent) {
                await();
            }
            byte[] content = answer.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status, content.length);
            exchange.getResponseBody().write(content);
            exchange.close();
        });
        server.start();
    }

    @AfterEach
    void stop() {
        finished.countDown();
        server.stop(0);
    }

    @Test
    void opensAPaymentWithAnExactAmount() {
        answer = success("{\"orderId\":\"A1\",\"paymentUrl\":\"https://pay.payriff.test/A1\"}");
        assertThat(client().open(PAYMENT)).isEqualTo(new Page("A1", "https://pay.payriff.test/A1"));
        assertThat(request).isEqualTo("POST /api/v3/orders secret");
        assertThat(rrn).isEqualTo(REQUEST.toString());
        assertThat(body)
                .contains("\"amount\":20.50")
                .contains("\"currency\":\"AZN\"")
                .contains("\"language\":\"RU\"")
                .contains("\"operation\":\"PURCHASE\"")
                .contains("\"callbackUrl\":\"https://shop.test/callback\"");
    }

    @Test
    void readsAmountsExactly() {
        answer = info("APPROVED", "12345678.91", "");
        Seen seen = client().read("A1");
        assertThat(seen).isEqualTo(new Seen(State.PAID, new BigDecimal("12345678.91"), "AZN", null));
        assertThat(request).isEqualTo("GET /api/v3/orders/A1 secret");

        answer = info("PARTIAL_REFUND", "20.00", ",\"refundedAmount\":5.10");
        assertThat(client().read("A1").refunded()).isEqualByComparingTo("5.10");
    }

    @Test
    void knowsEveryStatus() {
        Map.of(
                        "CREATED", State.WAITING,
                        "PENDING", State.WAITING,
                        "SOMETHING_NEW", State.WAITING,
                        "REFUND_IN_PROGRESS", State.WAITING,
                        "DECLINED", State.FAILED,
                        "CANCELED", State.FAILED,
                        "EXPIRED", State.FAILED,
                        "REFUNDED", State.REFUNDED,
                        "REVERSE", State.REFUNDED,
                        "PARTIAL_REFUND", State.PARTIALLY_REFUNDED)
                .forEach((name, state) -> {
                    answer = info(name, "1.00", "");
                    assertThat(client().read("A1").state()).as(name).isEqualTo(state);
                });
    }

    @Test
    void doesNotTrustAnUnclearAnswer() {
        PaymentProvider client = client();
        for (String unclear : new String[] {
            "<html>Bad Gateway</html>", "", "{}", "null", "{\"code\":\"01000\",\"message\":\"No\"}", success("null"),
            success("{\"paymentStatus\":\"APPROVED\"}")
        }) {
            answer = unclear;
            assertThatThrownBy(() -> client.read("A1")).as(unclear).isInstanceOf(PaymentProviderException.class);
            assertThatThrownBy(() -> client.open(PAYMENT)).as(unclear).isInstanceOf(PaymentProviderException.class);
        }
        answer = info("APPROVED", "20.50", "");
        status = 500;
        assertThatThrownBy(() -> client.read("A1")).isInstanceOf(PaymentProviderException.class);
    }

    @Test
    void refundsAPart() {
        answer = "{\"code\":\"00000\",\"message\":\"OK\"}";
        assertThat(client().refund("A1", Money.of("5"), "Broken").outcome()).isEqualTo(Outcome.DONE);
        assertThat(request).isEqualTo("POST /api/v3/refund secret");
        assertThat(body).contains("\"amount\":5.00").contains("\"orderId\":\"A1\"").contains("Broken");
    }

    @Test
    void tellsARefusedRefundFromAnUncertainOne() {
        String refusal = "{\"code\":\"01000\",\"message\":\"Refund time expired.\\n Support ticket: 840003\"}";
        assertThat(refund(400, refusal)).isEqualTo(Outcome.REFUSED);
        assertThat(refund(200, refusal)).isEqualTo(Outcome.REFUSED);
        assertThat(refund(401, "{\"code\":\"14010\",\"message\":\"Invalid secret key\"}")).isEqualTo(Outcome.NOT_SENT);
        assertThat(refund(429, "")).isEqualTo(Outcome.NOT_SENT);
        assertThat(refund(500, "{\"code\":\"15000\",\"message\":\"Internal Error\"}")).isEqualTo(Outcome.UNCONFIRMED);
        assertThat(refund(502, "<html></html>")).isEqualTo(Outcome.UNCONFIRMED);
        assertThat(refund(200, "<html></html>")).isEqualTo(Outcome.UNCONFIRMED);
        assertThat(refund(400, "<html></html>")).isEqualTo(Outcome.UNCONFIRMED);
    }

    @Test
    void doesNotCallATimeoutAFailure() {
        PaymentProvider impatient = client(Duration.ofMillis(500));
        silent = true;
        assertThat(impatient.refund("A1", Money.of("5"), "Broken").outcome()).isEqualTo(Outcome.UNCONFIRMED);
    }

    @Test
    void knowsNothingWasSentWhenPayriffIsUnreachable() {
        PaymentProvider client = client();
        server.stop(0);
        assertThat(client.refund("A1", Money.of("5"), "Broken").outcome()).isEqualTo(Outcome.NOT_SENT);
        assertThatThrownBy(() -> client.read("A1")).isInstanceOf(PaymentProviderException.class);
    }

    private Outcome refund(int code, String content) {
        status = code;
        answer = content;
        return client().refund("A1", Money.of("5"), "Broken").outcome();
    }

    private static String success(String payload) {
        return "{\"code\":\"00000\",\"message\":\"OK\",\"payload\":" + payload + "}";
    }

    private static String info(String state, String amount, String more) {
        return success("{\"orderId\":\"A1\",\"paymentStatus\":\"" + state + "\",\"amount\":" + amount
                + ",\"currencyType\":\"AZN\",\"paidAmount\":" + amount + more + "}");
    }

    private PaymentProvider client() {
        return client(Duration.ofSeconds(10));
    }

    private PaymentProvider client(Duration timeout) {
        String address = "http://127.0.0.1:" + server.getAddress().getPort() + "/api/v3";
        return new PayriffClient(
                new AppProperties.Payments(address, "secret", "https://shop.test", timeout, Duration.ofDays(30)),
                JsonMapper.builder().build());
    }

    private void await() {
        try {
            finished.await(20, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
