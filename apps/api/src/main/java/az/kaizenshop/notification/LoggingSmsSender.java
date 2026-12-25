package az.kaizenshop.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class LoggingSmsSender implements SmsSender {

    private static final Logger log = LoggerFactory.getLogger(LoggingSmsSender.class);

    @Override
    public boolean available() {
        return true;
    }

    @Override
    public SmsResult send(SmsMessage message) {
        log.info("SMS for {}: {}", message.phone(), message.text());
        return SmsResult.sent(null);
    }
}
