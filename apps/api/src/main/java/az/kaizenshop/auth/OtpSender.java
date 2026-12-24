package az.kaizenshop.auth;

public interface OtpSender {

    void send(String phone, String code);
}
