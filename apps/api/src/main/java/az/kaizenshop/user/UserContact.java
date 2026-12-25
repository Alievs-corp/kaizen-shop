package az.kaizenshop.user;

import java.util.UUID;

public record UserContact(UUID id, String phone, String name) {

    static UserContact from(User user) {
        return new UserContact(user.getId(), user.getPhone(), user.getName());
    }
}
