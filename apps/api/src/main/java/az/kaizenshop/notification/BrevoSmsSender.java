package az.kaizenshop.notification;

import az.kaizenshop.config.AppProperties;
import java.io.IOException;
import java.net.ConnectException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

public class BrevoSmsSender implements SmsSender {

    private static final Logger log = LoggerFactory.getLogger(BrevoSmsSender.class);
    private static final String PATH = "/v3/transactionalSMS/send";
    private static final String MARKETING = "marketing";
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(5);
    private static final Set<Integer> TEMPORARY = Set.of(401, 402, 403, 429);

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(CONNECT_TIMEOUT).build();
    private final URI endpoint;
    private final String apiKey;
    private final String sender;
    private final Duration timeout;
    private final JsonMapper json;

    public BrevoSmsSender(AppProperties.Sms properties, JsonMapper json) {
        this.endpoint = URI.create(properties.baseUrl() + PATH);
        this.apiKey = properties.apiKey();
        this.sender = properties.sender();
        this.timeout = properties.timeout();
        this.json = json;
    }

    @Override
    public boolean available() {
        return true;
    }

    @Override
    public SmsResult send(SmsMessage message) {
        HttpRequest request = HttpRequest.newBuilder(endpoint)
                .timeout(timeout)
                .header("api-key", apiKey)
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body(message)))
                .build();
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            return read(response);
        } catch (ConnectException | HttpConnectTimeoutException e) {
            return SmsResult.notSent("Brevo is unreachable");
        } catch (IOException e) {
            log.warn("Brevo did not confirm a message: {}", e.getClass().getSimpleName());
            return SmsResult.unconfirmed("Brevo did not confirm");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return SmsResult.unconfirmed("Interrupted while sending");
        }
    }

    private String body(SmsMessage message) {
        return json.writeValueAsString(Map.of(
                "sender", sender,
                "recipient", message.phone().replaceAll("\\D", ""),
                "content", message.text(),
                "type", MARKETING,
                "unicodeEnabled", true));
    }

    private SmsResult read(HttpResponse<String> response) {
        int status = response.statusCode();
        if (status >= 200 && status < 300) {
            return SmsResult.sent(reference(response.body()));
        }
        log.warn("Brevo answered {} to a message", status);
        if (TEMPORARY.contains(status)) {
            return SmsResult.notSent("Brevo answered " + status);
        }
        return status >= 500
                ? SmsResult.unconfirmed("Brevo answered " + status)
                : SmsResult.rejected("Brevo answered " + status);
    }

    private String reference(String body) {
        try {
            JsonNode id = json.readTree(body).path("messageId");
            return id.isMissingNode() || id.isNull() ? null : id.asString();
        } catch (JacksonException e) {
            return null;
        }
    }
}
