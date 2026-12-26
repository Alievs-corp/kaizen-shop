package az.kaizenshop.auth;

import az.kaizenshop.common.ApiException;

public class UnconfiguredOtpSender implements OtpSender {

    @Override
    public void send(String phone, String code) {
        throw ApiException.unavailable("SMS provider is not configured");
    }
}
