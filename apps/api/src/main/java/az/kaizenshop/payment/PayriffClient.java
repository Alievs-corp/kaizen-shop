package az.kaizenshop.payment;

import az.kaizenshop.common.Money;
import az.kaizenshop.config.AppProperties;
import java.io.IOException;
import java.math.BigDecimal;
import java.net.ConnectException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

@Component
public class PayriffClient implements PaymentProvider {

    private static final Logger log = LoggerFactory.getLogger(PayriffClient.class);
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(5);
    private static final String SUCCESS = "00000";
    private static final Set<Integer> NOT_PROCESSED = Set.of(401, 403, 429);
    private static final Set<String> LANGUAGES = Set.of("AZ", "RU", "EN");

    private final HttpClient http = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(CONNECT_TIMEOUT)
            .build();
    private final AppProperties.Payments settings;
    private final JsonMapper json;

    @Autowired
    public PayriffClient(AppProperties properties, JsonMapper json) {
        this(properties.payments(), json);
    }

    PayriffClient(AppProperties.Payments settings, JsonMapper json) {
        this.settings = settings;
        this.json = json;
    }

    private record Opened(String orderId, String paymentUrl) {
    }

    private record OpenedAnswer(String code, Opened payload) {
    }

    private record Info(String paymentStatus, BigDecimal amount, String currencyType, BigDecimal refundedAmount) {
    }

    private record InfoAnswer(String code, Info payload) {
    }

    private record PlainAnswer(String code, String message) {
    }

    @Override
    public boolean available() {
        return settings.configured();
    }

    @Override
    public Page open(NewPayment payment) {
        String language = payment.language().toUpperCase(Locale.ROOT);
        OpenedAnswer answer = ask(
                request("/orders")
                        .header("X-REQUEST-RRN", payment.requestId().toString())
                        .POST(content(Map.of(
                                "amount", payment.amount(),
                                "currency", Money.CURRENCY,
                                "language", LANGUAGES.contains(language) ? language : "AZ",
                                "operation", "PURCHASE",
                                "description", payment.description(),
                                "callbackUrl", payment.callbackUrl()))),
                OpenedAnswer.class);
        Opened opened = answer.payload();
        if (!SUCCESS.equals(answer.code())
                || opened == null
                || opened.orderId() == null
                || opened.paymentUrl() == null
                || !opened.paymentUrl().startsWith("http")) {
            throw new PaymentProviderException("Payriff did not open a payment, code " + answer.code());
        }
        return new Page(opened.orderId(), opened.paymentUrl());
    }

    @Override
    public Seen read(String reference) {
        InfoAnswer answer = ask(
                request("/orders/" + URLEncoder.encode(reference, StandardCharsets.UTF_8)).GET(), InfoAnswer.class);
        Info info = answer.payload();
        if (!SUCCESS.equals(answer.code())
                || info == null
                || info.paymentStatus() == null
                || info.amount() == null
                || info.currencyType() == null) {
            throw new PaymentProviderException("Payriff did not show a payment, code " + answer.code());
        }
        return new Seen(state(info.paymentStatus()), info.amount(), info.currencyType(), info.refundedAmount());
    }

    @Override
    public Sent refund(String reference, BigDecimal amount, String reason) {
        HttpRequest request = request("/refund")
                .POST(content(Map.of("orderId", reference, "amount", Money.of(amount), "refundReason", reason)))
                .build();
        try {
            return outcome(http.send(request, HttpResponse.BodyHandlers.ofString()));
        } catch (ConnectException | HttpConnectTimeoutException e) {
            return Sent.notSent("Payriff is unreachable");
        } catch (IOException e) {
            log.warn("Payriff did not confirm a refund: {}", e.getClass().getSimpleName());
            return Sent.unconfirmed("Payriff did not confirm");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Sent.unconfirmed("Interrupted while sending");
        }
    }

    private Sent outcome(HttpResponse<String> response) {
        int status = response.statusCode();
        if (NOT_PROCESSED.contains(status)) {
            log.warn("Payriff answered {} to a refund", status);
            return Sent.notSent("Payriff answered " + status);
        }
        PlainAnswer answer = parse(response.body(), PlainAnswer.class);
        if (status >= 500 || answer == null || answer.code() == null) {
            log.warn("Payriff answered {} to a refund", status);
            return Sent.unconfirmed("Payriff answered " + status);
        }
        if (status < 300 && SUCCESS.equals(answer.code())) {
            return Sent.done();
        }
        return Sent.refused("Payriff " + answer.code() + ": " + answer.message());
    }

    private <T> T ask(HttpRequest.Builder request, Class<T> type) {
        try {
            HttpResponse<String> response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
            T answer = parse(response.body(), type);
            if (response.statusCode() >= 300 || answer == null) {
                throw new PaymentProviderException("Payriff answered " + response.statusCode());
            }
            return answer;
        } catch (IOException e) {
            throw new PaymentProviderException("Payriff did not answer: " + e.getClass().getSimpleName());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new PaymentProviderException("Interrupted while waiting for Payriff");
        }
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create(settings.baseUrl() + path))
                .timeout(settings.timeout())
                .header("Authorization", settings.secretKey())
                .header("Content-Type", "application/json")
                .header("Accept", "application/json");
    }

    private HttpRequest.BodyPublisher content(Map<String, Object> body) {
        return HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body));
    }

    private <T> T parse(String body, Class<T> type) {
        try {
            return body.isBlank() ? null : json.readValue(body, type);
        } catch (JacksonException e) {
            return null;
        }
    }

    private static State state(String status) {
        return switch (status) {
            case "APPROVED" -> State.PAID;
            case "DECLINED", "CANCELED", "EXPIRED" -> State.FAILED;
            case "REFUNDED", "REVERSE" -> State.REFUNDED;
            case "PARTIAL_REFUND" -> State.PARTIALLY_REFUNDED;
            default -> State.WAITING;
        };
    }
}
