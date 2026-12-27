package az.kaizenshop.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.notification.SmsMessage;
import az.kaizenshop.notification.SmsResult;
import az.kaizenshop.notification.SmsType;
import az.kaizenshop.support.RecordingSmsSender;
import java.time.Duration;
import java.util.Locale;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.HttpStatus;
import org.springframework.mock.env.MockEnvironment;

@ExtendWith(OutputCaptureExtension.class)
class SmsOtpSenderTest {

    private static final String PHONE = "+994501112233";
    private static final String CODE = "482915";

    private final RecordingSmsSender sms = new RecordingSmsSender();

    @AfterEach
    void resetLanguage() {
        LocaleContextHolder.resetLocaleContext();
    }

    @Test
    void sendsTheCodeInTheLanguageOfTheVisitor() {
        for (String language : new String[] {"az", "ru", "en"}) {
            LocaleContextHolder.setLocale(Locale.of(language));
            new SmsOtpSender(sms).send(PHONE, CODE);
        }

        assertThat(sms.messages()).extracting(SmsMessage::type).containsOnly(SmsType.TRANSACTIONAL);
        assertThat(sms.messages()).extracting(SmsMessage::phone).containsOnly(PHONE);
        assertThat(sms.messages()).extracting(SmsMessage::text).doesNotHaveDuplicates().allSatisfy(text -> assertThat(text)
                .contains(CODE)
                .hasSizeLessThanOrEqualTo(70));
    }

    @Test
    void reportsAMessageThatWasNotSent() {
        SmsOtpSender sender = new SmsOtpSender(sms);
        for (SmsResult result : new SmsResult[] {SmsResult.notSent("down"), SmsResult.rejected("bad")}) {
            sms.answerWith(message -> result);
            assertThatThrownBy(() -> sender.send(PHONE, CODE))
                    .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus())
                            .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
        }

        sms.answerWith(message -> SmsResult.unconfirmed("timeout"));
        assertThatCode(() -> sender.send(PHONE, CODE)).doesNotThrowAnyException();
    }

    @Test
    void writesTheCodeToTheLogOnlyInTheLocalProfile(CapturedOutput output) {
        assertThat(sender(null, "production", "local")).isInstanceOf(UnconfiguredOtpSender.class);
        for (String profile : new String[] {"production", "test", "staging"}) {
            OtpSender sender = sender(null, profile);
            assertThatThrownBy(() -> sender.send(PHONE, CODE)).isInstanceOf(ApiException.class);
        }
        sender("stub-key", "local").send(PHONE, CODE);
        assertThat(output.getAll()).doesNotContain(CODE);

        sender(null, "local").send(PHONE, CODE);
        assertThat(output.getAll()).contains(CODE);
    }

    private OtpSender sender(String key, String... profiles) {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles(profiles);
        AppProperties.Sms properties = new AppProperties.Sms("http://127.0.0.1:1", key, "Kaizen", Duration.ofSeconds(1));
        return new OtpConfig()
                .otpSender(new AppProperties(null, null, null, null, null, properties, null, null, null), environment, sms);
    }
}
