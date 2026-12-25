package az.kaizenshop.notification;

import az.kaizenshop.config.AppProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import tools.jackson.databind.json.JsonMapper;

@Configuration
public class SmsConfig {

    private static final Profiles LOCAL = Profiles.of("(local | test) & !production");

    @Bean
    public SmsSender smsSender(AppProperties properties, Environment environment, JsonMapper json) {
        if (properties.sms().configured()) {
            return new BrevoSmsSender(properties.sms(), json);
        }
        return environment.acceptsProfiles(LOCAL) ? new LoggingSmsSender() : new UnconfiguredSmsSender();
    }
}
