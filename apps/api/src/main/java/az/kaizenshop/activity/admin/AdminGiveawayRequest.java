package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.GiveawayKind;
import az.kaizenshop.catalog.Accents;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record AdminGiveawayRequest(
        @Size(max = 160) String slug,
        @NotNull GiveawayKind kind,
        @NotNull @Valid ActivityTexts.Title title,
        @NotNull @Valid ActivityTexts.Line prize,
        @NotNull @Valid ActivityTexts.LongText rules,
        @NotNull @Pattern(regexp = Accents.PATTERN) String accent,
        @Size(max = 500) @Pattern(regexp = ActivityTexts.IMAGE) String imageUrl,
        @NotNull Instant opensAt,
        @NotNull Instant closesAt,
        @NotNull @Min(1) @Max(100) Integer winnerCount,
        @NotNull Boolean active) {
}
