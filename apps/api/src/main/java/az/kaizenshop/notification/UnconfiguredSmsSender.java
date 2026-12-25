package az.kaizenshop.notification;

public class UnconfiguredSmsSender implements SmsSender {

    @Override
    public boolean available() {
        return false;
    }

    @Override
    public SmsResult send(SmsMessage message) {
        return SmsResult.notSent("SMS provider is not configured");
    }
}
