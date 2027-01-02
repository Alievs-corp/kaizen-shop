package az.kaizenshop.user;

import java.util.UUID;

public record UserContact(UUID id, String name, String phone, String email) {

    static UserContact from(User user) {
        return new UserContact(user.getId(), user.getName(), user.getPhone(), user.getEmail());
    }
}
