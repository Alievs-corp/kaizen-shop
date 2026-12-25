package az.kaizenshop.activity.admin;

import az.kaizenshop.catalog.Accents;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record AdminNewsRequest(
        @Size(max = 160) String slug,
        @NotNull @Valid ActivityTexts.Title title,
        @NotNull @Valid ActivityTexts.Summary summary,
        @NotNull @Valid ActivityTexts.Article body,
        @NotNull @Pattern(regexp = Accents.PATTERN) String accent,
        @Size(max = 500) @Pattern(regexp = ActivityTexts.IMAGE) String imageUrl,
        @NotNull Instant publishedAt,
        @NotNull Boolean active) {
}
