package az.kaizenshop.user;

import az.kaizenshop.security.Permission;
import az.kaizenshop.security.Role;
import java.util.List;
import java.util.UUID;

public record UserResponse(
        UUID id, String phone, String email, String name, Role role, String locale, List<Permission> permissions) {

    static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getPhone(),
                user.getEmail(),
                user.getName(),
                user.getRole(),
                user.getLocale(),
                user.effectivePermissions().stream().sorted().toList());
    }
}
