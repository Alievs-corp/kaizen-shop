package az.kaizenshop.notification;

public record SmsResult(Outcome outcome, String reference, String detail) {

    public enum Outcome {
        SENT,
        REJECTED,
        NOT_SENT,
        UNCONFIRMED
    }

    public static SmsResult sent(String reference) {
        return new SmsResult(Outcome.SENT, reference, null);
    }

    public static SmsResult rejected(String detail) {
        return new SmsResult(Outcome.REJECTED, null, detail);
    }

    public static SmsResult notSent(String detail) {
        return new SmsResult(Outcome.NOT_SENT, null, detail);
    }

    public static SmsResult unconfirmed(String detail) {
        return new SmsResult(Outcome.UNCONFIRMED, null, detail);
    }
}
