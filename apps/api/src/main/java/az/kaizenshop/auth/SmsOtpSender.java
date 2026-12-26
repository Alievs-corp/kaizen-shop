package az.kaizenshop.auth;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.notification.SmsMessage;
import az.kaizenshop.notification.SmsResult;
import az.kaizenshop.notification.SmsSender;
import az.kaizenshop.notification.SmsType;

public class SmsOtpSender implements OtpSender {

    private static final LocalizedText TEXT = LocalizedText.of(
            "Kaizen Shop kodu: %s. Heç kimə deməyin.",
            "Код Kaizen Shop: %s. Никому не сообщайте.",
            "Kaizen Shop code: %s. Do not share it.");

    private final SmsSender sms;

    public SmsOtpSender(SmsSender sms) {
        this.sms = sms;
    }

    @Override
    public void send(String phone, String code) {
        SmsResult result = sms.send(new SmsMessage(phone, TEXT.current().formatted(code), SmsType.TRANSACTIONAL));
        switch (result.outcome()) {
            case SENT, UNCONFIRMED -> {
            }
            case REJECTED, NOT_SENT -> throw ApiException.unavailable("The code could not be sent, try again later");
        }
    }
}
