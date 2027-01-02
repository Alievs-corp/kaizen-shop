package az.kaizenshop.auth;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ClientNetwork;
import az.kaizenshop.common.RateLimiter;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class PasswordService {

    private static final int MIN_LENGTH = 8;
    private static final int MAX_BYTES = 72;
    private static final int REGISTRATIONS_PER_ADDRESS = 20;
    private static final int SIGN_INS_PER_ADDRESS = 60;
    private static final int SIGN_INS_PER_EMAIL_AND_ADDRESS = 10;
    private static final int SIGN_INS_PER_EMAIL = 100;
    private static final Duration HOUR = Duration.ofHours(1);
    private static final Duration QUARTER = Duration.ofMinutes(15);

    private final RateLimiter rateLimiter;
    private final PasswordEncoder encoder = new BCryptPasswordEncoder();
    private final String unknownAccountHash = encoder.encode("no account has this password");

    public PasswordService(RateLimiter rateLimiter) {
        this.rateLimiter = rateLimiter;
    }

    public void limitRegistrations(String address) {
        rateLimiter.check("register:" + ClientNetwork.of(address), REGISTRATIONS_PER_ADDRESS, HOUR);
    }

    public void limitSignIns(String email, String address) {
        String network = ClientNetwork.of(address);
        rateLimiter.check("login:address:" + network, SIGN_INS_PER_ADDRESS, QUARTER);
        rateLimiter.check("login:pair:" + network + ":" + email, SIGN_INS_PER_EMAIL_AND_ADDRESS, QUARTER);
        rateLimiter.check("login:email:" + email, SIGN_INS_PER_EMAIL, HOUR);
    }

    public String hash(String password) {
        if (password.length() < MIN_LENGTH || tooLong(password)) {
            throw ApiException.invalid("password", "Use 8 to 72 characters");
        }
        return encoder.encode(password);
    }

    public boolean matches(String password, String hash) {
        boolean same = !tooLong(password) && encoder.matches(password, hash == null ? unknownAccountHash : hash);
        return same && hash != null;
    }

    private static boolean tooLong(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES;
    }
}
