package az.kaizenshop.activity.admin;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Collection;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

final class DrawMath {

    private static final int SEED_BYTES = 32;

    private DrawMath() {
    }

    static String newSeed(SecureRandom random) {
        byte[] bytes = new byte[SEED_BYTES];
        random.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    static List<UUID> winners(String seed, Collection<UUID> entryIds, int count) {
        return entryIds.stream()
                .map(UUID::toString)
                .sorted(Comparator.comparing((String id) -> sha256(seed + ":" + id)))
                .limit(count)
                .map(UUID::fromString)
                .toList();
    }

    static String digest(Collection<UUID> entryIds) {
        return sha256(entryIds.stream().map(UUID::toString).sorted().collect(Collectors.joining("\n")));
    }

    private static String sha256(String text) {
        try {
            return HexFormat.of()
                    .formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
