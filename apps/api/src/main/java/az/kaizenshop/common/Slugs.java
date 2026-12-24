package az.kaizenshop.common;

import java.text.Normalizer;
import java.util.Locale;
import java.util.function.Predicate;

public final class Slugs {

    private Slugs() {
    }

    public static String of(String value) {
        String mapped = value.trim()
                .replace("ə", "e")
                .replace("Ə", "e")
                .replace("ı", "i")
                .replace("İ", "i")
                .replace("ş", "s")
                .replace("Ş", "s")
                .replace("ğ", "g")
                .replace("Ğ", "g")
                .replace("ç", "c")
                .replace("Ç", "c")
                .replace("ö", "o")
                .replace("Ö", "o")
                .replace("ü", "u")
                .replace("Ü", "u");
        String ascii = Normalizer.normalize(mapped, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        String slug = ascii.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        return slug.isEmpty() ? "item" : slug;
    }

    public static String unique(String value, Predicate<String> taken) {
        String base = of(value);
        String candidate = base;
        int counter = 2;
        while (taken.test(candidate)) {
            candidate = base + "-" + counter++;
        }
        return candidate;
    }
}
