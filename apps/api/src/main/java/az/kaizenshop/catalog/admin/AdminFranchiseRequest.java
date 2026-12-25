package az.kaizenshop.catalog.admin;

import az.kaizenshop.catalog.Accents;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AdminFranchiseRequest(
        @Size(max = 160) String slug,
        @NotNull @Valid AdminCategoryRequest.Name name,
        @Pattern(regexp = Accents.PATTERN) String accent,
        @Min(0) Integer sortOrder,
        Boolean active) {
}
