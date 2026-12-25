package az.kaizenshop.activity.admin;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Slugs;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.function.Predicate;

final class ActivityTexts {

    static final String IMAGE = "https?://\\S+|/(?!/)\\S*";

    private ActivityTexts() {
    }

    public record Title(@NotBlank @Size(max = 160) String az, @Size(max = 160) String ru, @Size(max = 160) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record Line(@NotBlank @Size(max = 255) String az, @Size(max = 255) String ru, @Size(max = 255) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record Summary(@Size(max = 300) String az, @Size(max = 300) String ru, @Size(max = 300) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record LongText(@Size(max = 5000) String az, @Size(max = 5000) String ru, @Size(max = 5000) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record Article(@NotBlank @Size(max = 10000) String az, @Size(max = 10000) String ru, @Size(max = 10000) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    static String slugFor(String requested, String title, Predicate<String> taken) {
        if (requested == null || requested.isBlank()) {
            return Slugs.unique(title, taken);
        }
        String slug = Slugs.of(requested);
        if (taken.test(slug)) {
            throw ApiException.conflict("Slug already in use");
        }
        return slug;
    }
}
