package az.kaizenshop.support;

import az.kaizenshop.auth.OtpSender;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class RecordingOtpSender implements OtpSender {

    private final Map<String, String> codes = new ConcurrentHashMap<>();

    @Override
    public void send(String phone, String code) {
        codes.put(phone, code);
    }

    public String codeFor(String phone) {
        return codes.get(phone);
    }

    public void clear() {
        codes.clear();
    }
}
