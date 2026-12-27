package az.kaizenshop.payment;

import java.math.BigDecimal;
import java.util.UUID;

public interface PaymentProvider {

    enum State {
        WAITING,
        PAID,
        FAILED,
        REFUNDED,
        PARTIALLY_REFUNDED
    }

    enum Outcome {
        DONE,
        REFUSED,
        NOT_SENT,
        UNCONFIRMED
    }

    record NewPayment(UUID requestId, BigDecimal amount, String description, String language, String callbackUrl) {
    }

    record Page(String reference, String url) {
    }

    record Seen(State state, BigDecimal amount, String currency, BigDecimal refunded) {
    }

    record Sent(Outcome outcome, String problem) {

        public static Sent done() {
            return new Sent(Outcome.DONE, null);
        }

        public static Sent refused(String problem) {
            return new Sent(Outcome.REFUSED, problem);
        }

        public static Sent notSent(String problem) {
            return new Sent(Outcome.NOT_SENT, problem);
        }

        public static Sent unconfirmed(String problem) {
            return new Sent(Outcome.UNCONFIRMED, problem);
        }
    }

    boolean available();

    Page open(NewPayment payment);

    Seen read(String reference);

    Sent refund(String reference, BigDecimal amount, String reason);
}
