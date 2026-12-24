package az.kaizenshop.support;

import az.kaizenshop.common.CacheStore;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

public class InMemoryCacheStore implements CacheStore {

    private record Entry(String value, Instant expiresAt) {
    }

    private final Map<String, Entry> entries = new HashMap<>();
    private final Clock clock;

    public InMemoryCacheStore(Clock clock) {
        this.clock = clock;
    }

    public synchronized void clear() {
        entries.clear();
    }

    @Override
    public synchronized Optional<String> get(String key) {
        return live(key).map(Entry::value);
    }

    @Override
    public synchronized void set(String key, String value, Duration ttl) {
        entries.put(key, new Entry(value, clock.instant().plus(ttl)));
    }

    @Override
    public synchronized boolean setIfAbsent(String key, String value, Duration ttl) {
        if (live(key).isPresent()) {
            return false;
        }
        set(key, value, ttl);
        return true;
    }

    @Override
    public synchronized long increment(String key, Duration ttlWhenCreated) {
        Optional<Entry> current = live(key);
        if (current.isEmpty()) {
            set(key, "1", ttlWhenCreated);
            return 1;
        }
        long next = Long.parseLong(current.get().value()) + 1;
        entries.put(key, new Entry(Long.toString(next), current.get().expiresAt()));
        return next;
    }

    @Override
    public synchronized boolean delete(String key) {
        boolean existed = live(key).isPresent();
        entries.remove(key);
        return existed;
    }

    @Override
    public synchronized boolean exists(String key) {
        return live(key).isPresent();
    }

    private Optional<Entry> live(String key) {
        Entry entry = entries.get(key);
        if (entry == null) {
            return Optional.empty();
        }
        if (!entry.expiresAt().isAfter(clock.instant())) {
            entries.remove(key);
            return Optional.empty();
        }
        return Optional.of(entry);
    }
}
