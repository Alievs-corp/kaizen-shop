package az.kaizenshop.notification;

public enum SmsType {
    MARKETING("marketing"),
    TRANSACTIONAL("transactional");

    private final String code;

    SmsType(String code) {
        this.code = code;
    }

    String code() {
        return code;
    }
}
