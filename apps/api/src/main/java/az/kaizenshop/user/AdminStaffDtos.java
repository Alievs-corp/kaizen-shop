package az.kaizenshop.user;

import az.kaizenshop.security.Permission;
import az.kaizenshop.security.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public final class AdminStaffDtos {

    private AdminStaffDtos() {
    }

    public record StaffCreate(
            @NotBlank @Size(max = 30) String phone,
            @NotBlank @Size(max = 120) String name,
            @NotNull Role role,
            Set<@NotNull Permission> permissions) {
    }

    public record StaffUpdate(
            @NotBlank @Size(max = 120) String name,
            @NotNull Role role,
            @NotNull UserStatus status,
            Set<@NotNull Permission> permissions) {
    }

    public record StaffMember(
            UUID id,
            String phone,
            String name,
            Role role,
            UserStatus status,
            List<Permission> permissions,
            Instant createdAt) {

        static StaffMember from(User user) {
            return new StaffMember(
                    user.getId(),
                    user.getPhone(),
                    user.getName(),
                    user.getRole(),
                    user.getStatus(),
                    user.effectivePermissions().stream().sorted().toList(),
                    user.getCreatedAt());
        }
    }
}
