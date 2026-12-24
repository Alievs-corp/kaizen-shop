package az.kaizenshop.common;

import java.time.Duration;
import java.util.Optional;

public interface CacheStore {

    Optional<String> get(String key);

    void set(String key, String value, Duration ttl);

    boolean setIfAbsent(String key, String value, Duration ttl);

    long increment(String key, Duration ttlWhenCreated);

    boolean delete(String key);

    boolean exists(String key);
}
