package az.kaizenshop.catalog.admin;

import az.kaizenshop.catalog.Accents;
import az.kaizenshop.common.LocalizedText;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record AdminCategoryRequest(
        @Size(max = 160) String slug,
        @NotNull @Valid Name name,
        UUID parentId,
        @Pattern(regexp = Accents.PATTERN) String accent,
        @Size(max = 500) String imageUrl,
        @Min(0) Integer sortOrder,
        Boolean active) {

    public record Name(
            @NotBlank @Size(max = 160) String az,
            @Size(max = 160) String ru,
            @Size(max = 160) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }
}
