package az.kaizenshop.notification;

public record SmsMessage(String phone, String text, SmsType type) {

    public SmsMessage(String phone, String text) {
        this(phone, text, SmsType.MARKETING);
    }
}
