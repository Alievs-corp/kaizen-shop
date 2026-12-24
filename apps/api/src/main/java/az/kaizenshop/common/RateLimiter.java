package az.kaizenshop.common;

import java.time.Duration;
import org.springframework.stereotype.Component;

@Component
public class RateLimiter {

    private static final String PREFIX = "rate:";

    private final CacheStore cache;

    public RateLimiter(CacheStore cache) {
        this.cache = cache;
    }

    public void check(String key, int limit, Duration window) {
        if (cache.increment(PREFIX + key, window) > limit) {
            throw ApiException.tooMany("Too many requests, try again later");
        }
    }
}
