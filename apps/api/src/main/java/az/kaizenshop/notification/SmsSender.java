package az.kaizenshop.notification;

public interface SmsSender {

    boolean available();

    SmsResult send(SmsMessage message);
}
