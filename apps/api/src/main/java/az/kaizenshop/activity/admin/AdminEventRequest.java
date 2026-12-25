package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.EventKind;
import az.kaizenshop.catalog.Accents;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record AdminEventRequest(
        @Size(max = 160) String slug,
        @NotNull EventKind kind,
        @NotNull @Valid ActivityTexts.Title title,
        @NotNull @Valid ActivityTexts.Summary summary,
        @NotNull @Valid ActivityTexts.LongText description,
        @NotNull @Valid ActivityTexts.Line place,
        @NotNull @Pattern(regexp = Accents.PATTERN) String accent,
        @Size(max = 500) @Pattern(regexp = ActivityTexts.IMAGE) String imageUrl,
        @NotNull Instant startsAt,
        @NotNull Instant endsAt,
        @NotNull Instant registrationClosesAt,
        @Min(1) @Max(100_000) Integer capacity,
        @NotNull Boolean active,
        @NotNull Boolean cancelled) {
}
