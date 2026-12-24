package az.kaizenshop.user;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @Size(max = 120) String name,
        @Pattern(regexp = "az|ru|en") String locale) {
}
