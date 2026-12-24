package az.kaizenshop.common;

import jakarta.persistence.Embeddable;
import java.util.List;
import org.springframework.context.i18n.LocaleContextHolder;

@Embeddable
public record LocalizedText(String az, String ru, String en) {

    public static final String DEFAULT_LANGUAGE = "az";
    public static final List<String> LANGUAGES = List.of("az", "ru", "en");

    public static LocalizedText of(String az, String ru, String en) {
        return new LocalizedText(clean(az), clean(ru), clean(en));
    }

    public static LocalizedText same(String value) {
        return of(value, value, value);
    }

    public static LocalizedText empty() {
        return same("");
    }

    public String current() {
        return resolve(LocaleContextHolder.getLocale().getLanguage());
    }

    public String resolve(String language) {
        String requested = switch (language == null ? DEFAULT_LANGUAGE : language) {
            case "ru" -> ru;
            case "en" -> en;
            default -> az;
        };
        if (requested != null && !requested.isBlank()) {
            return requested;
        }
        return az == null ? "" : az;
    }

    private static String clean(String value) {
        return value == null ? "" : value.trim();
    }
}
