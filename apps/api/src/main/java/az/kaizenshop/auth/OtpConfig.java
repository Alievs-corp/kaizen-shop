package az.kaizenshop.auth;

import az.kaizenshop.config.AppProperties;
import az.kaizenshop.notification.SmsSender;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

@Configuration
public class OtpConfig {

    private static final Profiles LOCAL = Profiles.of("local & !production");

    @Bean
    public OtpSender otpSender(AppProperties properties, Environment environment, SmsSender sms) {
        if (properties.sms().configured()) {
            return new SmsOtpSender(sms);
        }
        return environment.acceptsProfiles(LOCAL) ? new LoggingOtpSender() : new UnconfiguredOtpSender();
    }
}
