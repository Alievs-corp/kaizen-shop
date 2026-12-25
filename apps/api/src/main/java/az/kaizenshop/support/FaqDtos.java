package az.kaizenshop.support;

import az.kaizenshop.common.LocalizedText;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class FaqDtos {

    private FaqDtos() {
    }

    public record FaqResponse(UUID id, String question, String answer) {

        static FaqResponse from(FaqEntry entry) {
            return new FaqResponse(entry.getId(), entry.getQuestion().current(), entry.getAnswer().current());
        }
    }

    public record AdminFaqEntry(
            UUID id,
            LocalizedText question,
            LocalizedText answer,
            String keywords,
            int sortOrder,
            boolean active,
            Instant updatedAt) {

        static AdminFaqEntry from(FaqEntry entry) {
            return new AdminFaqEntry(
                    entry.getId(),
                    entry.getQuestion(),
                    entry.getAnswer(),
                    entry.getKeywords(),
                    entry.getSortOrder(),
                    entry.isActive(),
                    entry.getUpdatedAt());
        }
    }

    public record FaqRequest(
            @NotNull @Valid Question question,
            @NotNull @Valid Answer answer,
            @Size(max = 500) String keywords,
            @Min(0) Integer sortOrder,
            Boolean active) {
    }

    public record Question(
            @NotBlank @Size(max = 300) String az, @Size(max = 300) String ru, @Size(max = 300) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record Answer(
            @NotBlank @Size(max = 2000) String az, @Size(max = 2000) String ru, @Size(max = 2000) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }
}
