package az.kaizenshop.notification;

import static org.assertj.core.api.Assertions.assertThat;

import az.kaizenshop.config.AppProperties;
import az.kaizenshop.notification.SmsResult.Outcome;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

class BrevoSmsSenderTest {

    private final JsonMapper json = JsonMapper.builder().build();
    private final AtomicReference<String> body = new AtomicReference<>();
    private final AtomicReference<String> request = new AtomicReference<>();
    private final AtomicInteger calls = new AtomicInteger();
    private HttpServer server;
    private volatile int status = 201;
    private volatile String answer = "{\"reference\":\"r\",\"messageId\":1511882900176220,\"remainingCredits\":80}";
    private volatile long delay;

    @BeforeEach
    void start() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            calls.incrementAndGet();
            request.set(exchange.getRequestMethod() + " " + exchange.getRequestURI().getPath() + " "
                    + exchange.getRequestHeaders().getFirst("api-key"));
            body.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            pause();
            byte[] content = answer.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status, content.length);
            exchange.getResponseBody().write(content);
            exchange.close();
        });
        server.start();
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    @Test
    void sendsTheMessageTheWayBrevoExpectsIt() {
        SmsResult result = sender().send(new SmsMessage("+994501112233", "Yeni gələnlər"));

        assertThat(result).isEqualTo(SmsResult.sent("1511882900176220"));
        assertThat(request.get()).isEqualTo("POST /v3/transactionalSMS/send stub-key");
        JsonNode sent = json.readTree(body.get());
        assertThat(sent.get("recipient").asString()).isEqualTo("994501112233");
        assertThat(sent.get("sender").asString()).isEqualTo("Kaizen");
        assertThat(sent.get("content").asString()).isEqualTo("Yeni gələnlər");
        assertThat(sent.get("type").asString()).isEqualTo("marketing");
        assertThat(sent.get("unicodeEnabled").asBoolean()).isTrue();
    }

    @Test
    void sendsCodesAsTransactionalMessages() {
        sender().send(new SmsMessage("+994501112233", "123456", SmsType.TRANSACTIONAL));

        assertThat(json.readTree(body.get()).get("type").asString()).isEqualTo("transactional");
    }

    @Test
    void tellsARefusalFromAnUncertainAnswer() {
        Map<Integer, Outcome> outcomes = Map.of(
                400, Outcome.REJECTED,
                401, Outcome.NOT_SENT,
                402, Outcome.NOT_SENT,
                429, Outcome.NOT_SENT,
                500, Outcome.UNCONFIRMED,
                503, Outcome.UNCONFIRMED);
        outcomes.forEach((code, outcome) -> {
            status = code;
            answer = "{}";
            assertThat(sender().send(new SmsMessage("+994501112233", "Salam")).outcome()).isEqualTo(outcome);
        });
        assertThat(calls.get()).isEqualTo(outcomes.size());
    }

    @Test
    void doesNotCallATimeoutAFailure() {
        delay = 1500;

        assertThat(sender().send(new SmsMessage("+994501112233", "Salam")).outcome()).isEqualTo(Outcome.UNCONFIRMED);
        assertThat(calls.get()).isEqualTo(1);
    }

    @Test
    void knowsNothingWasSentWhenBrevoIsUnreachable() {
        SmsSender sender = sender();
        server.stop(0);

        assertThat(sender.send(new SmsMessage("+994501112233", "Salam")).outcome()).isEqualTo(Outcome.NOT_SENT);
    }

    private SmsSender sender() {
        String address = "http://127.0.0.1:" + server.getAddress().getPort();
        return new BrevoSmsSender(new AppProperties.Sms(address, "stub-key", "Kaizen", Duration.ofMillis(700)), json);
    }

    private void pause() {
        try {
            Thread.sleep(delay);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
