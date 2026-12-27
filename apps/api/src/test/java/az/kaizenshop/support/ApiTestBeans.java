package az.kaizenshop.support;

import java.time.Clock;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

@TestConfiguration(proxyBeanMethods = false)
public class ApiTestBeans {

    @Bean
    @Primary
    public InMemoryCacheStore inMemoryCacheStore(Clock clock) {
        return new InMemoryCacheStore(clock);
    }

    @Bean
    @Primary
    public RecordingMediaStorage recordingMediaStorage() {
        return new RecordingMediaStorage();
    }

    @Bean
    @Primary
    public RecordingOtpSender recordingOtpSender() {
        return new RecordingOtpSender();
    }

    @Bean
    @Primary
    public RecordingSmsSender recordingSmsSender() {
        return new RecordingSmsSender();
    }

    @Bean
    @Primary
    public FakePaymentProvider fakePaymentProvider() {
        return new FakePaymentProvider();
    }
}
