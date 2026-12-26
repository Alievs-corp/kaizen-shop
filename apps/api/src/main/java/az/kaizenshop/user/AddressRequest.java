package az.kaizenshop.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AddressRequest(
        @Size(max = 60) String label,
        @NotBlank @Size(max = 120) String recipientName,
        @NotBlank @Size(max = 30) String phone,
        @NotBlank @Size(max = 80) String city,
        @NotBlank @Size(max = 250) String line,
        @Size(max = 250) String note,
        boolean isDefault) {
}
