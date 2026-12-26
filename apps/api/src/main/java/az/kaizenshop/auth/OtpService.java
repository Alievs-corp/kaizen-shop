package az.kaizenshop.auth;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.CacheStore;
import az.kaizenshop.common.ClientNetwork;
import az.kaizenshop.common.RateLimiter;
import az.kaizenshop.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Service;

@Service
public class OtpService {

    private static final String CODE_PREFIX = "otp:code:";
    private static final String ATTEMPTS_PREFIX = "otp:attempts:";
    private static final String REQUESTS_PREFIX = "otp:requests:";
    private static final String ADDRESS_PREFIX = "otp:address:";
    private static final String COOLDOWN_PREFIX = "otp:cooldown:";
    private static final String HMAC = "HmacSHA256";
    private static final String EXPIRED = "Code expired or not requested";

    private final CacheStore cache;
    private final RateLimiter rateLimiter;
    private final OtpSender sender;
    private final AppProperties.Otp properties;
    private final byte[] pepper;
    private final SecureRandom random = new SecureRandom();

    public OtpService(CacheStore cache, RateLimiter rateLimiter, OtpSender sender, AppProperties appProperties) {
        this.cache = cache;
        this.rateLimiter = rateLimiter;
        this.sender = sender;
        this.properties = appProperties.otp();
        this.pepper = appProperties.jwt().secret().getBytes(StandardCharsets.UTF_8);
    }

    public Duration request(String phone, String address) {
        rateLimiter.check(
                ADDRESS_PREFIX + ClientNetwork.of(address),
                properties.maxAddressRequests(),
                properties.addressWindow());
        if (cache.exists(COOLDOWN_PREFIX + phone)) {
            throw waitForCooldown();
        }
        rateLimiter.check(REQUESTS_PREFIX + phone, properties.maxRequests(), properties.requestWindow());
        if (!cache.setIfAbsent(COOLDOWN_PREFIX + phone, "1", properties.resendCooldown())) {
            throw waitForCooldown();
        }
        String code = generateCode();
        cache.set(CODE_PREFIX + phone, hash(phone, code), properties.ttl());
        cache.delete(ATTEMPTS_PREFIX + phone);
        try {
            sender.send(phone, code);
        } catch (ApiException e) {
            cache.delete(CODE_PREFIX + phone);
            cache.delete(COOLDOWN_PREFIX + phone);
            throw e;
        }
        return properties.resendCooldown();
    }

    public void verify(String phone, String code) {
        String stored = cache.get(CODE_PREFIX + phone)
                .orElseThrow(() -> ApiException.badRequest(EXPIRED));
        long attempts = cache.increment(ATTEMPTS_PREFIX + phone, properties.ttl());
        if (attempts > properties.maxAttempts()) {
            cache.delete(CODE_PREFIX + phone);
            cache.delete(ATTEMPTS_PREFIX + phone);
            throw ApiException.tooMany("Too many attempts, request a new code");
        }
        boolean matches = MessageDigest.isEqual(
                stored.getBytes(StandardCharsets.UTF_8), hash(phone, code).getBytes(StandardCharsets.UTF_8));
        if (!matches) {
            throw ApiException.badRequest("Invalid code");
        }
        if (!cache.delete(CODE_PREFIX + phone)) {
            throw ApiException.badRequest(EXPIRED);
        }
        cache.delete(ATTEMPTS_PREFIX + phone);
    }

    private static ApiException waitForCooldown() {
        return ApiException.tooMany("Wait before requesting a new code");
    }

    private String generateCode() {
        int bound = (int) Math.pow(10, properties.length());
        return String.format("%0" + properties.length() + "d", random.nextInt(bound));
    }

    private String hash(String phone, String code) {
        try {
            Mac mac = Mac.getInstance(HMAC);
            mac.init(new SecretKeySpec(pepper, HMAC));
            return HexFormat.of().formatHex(mac.doFinal((phone + ":" + code).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
