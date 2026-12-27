package az.kaizenshop.notification;

import static org.assertj.core.api.Assertions.assertThat;

import az.kaizenshop.config.AppProperties;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import tools.jackson.databind.json.JsonMapper;

class SmsConfigTest {

    private final JsonMapper json = JsonMapper.builder().build();

    @Test
    void picksTheSenderFromTheKeyAndTheProfile() {
        assertThat(sender(null, "local")).isInstanceOf(LoggingSmsSender.class);
        assertThat(sender("", "local")).isInstanceOf(LoggingSmsSender.class);
        assertThat(sender(null, "production")).isInstanceOf(UnconfiguredSmsSender.class);
        assertThat(sender(null, "production", "local")).isInstanceOf(UnconfiguredSmsSender.class);
        assertThat(sender("stub-key", "production")).isInstanceOf(BrevoSmsSender.class);
    }

    private SmsSender sender(String key, String... profiles) {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles(profiles);
        AppProperties.Sms sms = new AppProperties.Sms("http://127.0.0.1:1", key, "Kaizen", Duration.ofSeconds(1));
        AppProperties properties = new AppProperties(null, null, null, null, null, sms, null, null, null);
        return new SmsConfig().smsSender(properties, environment, json);
    }
}
