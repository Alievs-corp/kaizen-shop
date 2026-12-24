package az.kaizenshop.user;

import az.kaizenshop.security.Role;
import java.util.UUID;

public record UserResponse(UUID id, String phone, String name, Role role, String locale) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getPhone(), user.getName(), user.getRole(), user.getLocale());
    }
}
