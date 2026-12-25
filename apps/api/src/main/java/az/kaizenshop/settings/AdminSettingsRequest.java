package az.kaizenshop.settings;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AdminSettingsRequest(
        @Size(max = 20) @Pattern(regexp = "[+0-9 ()-]*") String phone,
        @Size(max = 255) @Email String email,
        @Size(max = 255) String address,
        @Size(max = 500) @Pattern(regexp = LINK) String instagramUrl,
        @Size(max = 500) @Pattern(regexp = LINK) String tiktokUrl,
        @Size(max = 500) @Pattern(regexp = LINK) String youtubeUrl,
        @Size(max = 500) @Pattern(regexp = LINK) String telegramUrl,
        @Size(max = 500) @Pattern(regexp = LINK) String whatsappUrl) {

    static final String LINK = "(https://\\S+)?";
}
