package az.kaizenshop.support;

import az.kaizenshop.notification.SmsMessage;
import az.kaizenshop.notification.SmsResult;
import az.kaizenshop.notification.SmsSender;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Function;

public class RecordingSmsSender implements SmsSender {

    private final List<SmsMessage> messages = new CopyOnWriteArrayList<>();
    private volatile Function<SmsMessage, SmsResult> answer = message -> SmsResult.sent("ref");

    @Override
    public boolean available() {
        return true;
    }

    @Override
    public SmsResult send(SmsMessage message) {
        messages.add(message);
        return answer.apply(message);
    }

    public void answerWith(Function<SmsMessage, SmsResult> next) {
        answer = next;
    }

    public List<SmsMessage> messages() {
        return messages;
    }

    public List<String> phones() {
        return messages.stream().map(SmsMessage::phone).sorted().toList();
    }

    public void clear() {
        messages.clear();
        answer = message -> SmsResult.sent("ref");
    }
}
