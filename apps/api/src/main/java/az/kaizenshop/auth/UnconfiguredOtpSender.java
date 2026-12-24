package az.kaizenshop.auth;

import az.kaizenshop.common.ApiException;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("production | (!local & !test)")
public class UnconfiguredOtpSender implements OtpSender {

    @Override
    public void send(String phone, String code) {
        throw ApiException.unavailable("SMS provider is not configured");
    }
}
