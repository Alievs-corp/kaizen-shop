package az.kaizenshop.user;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.security.Role;
import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository users;

    public UserService(UserRepository users) {
        this.users = users;
    }

    @Transactional
    public User findOrCreateByPhone(String phone) {
        return users.findByPhone(phone).orElseGet(() -> {
            User user = new User();
            user.setPhone(phone);
            return users.save(user);
        });
    }

    @Transactional(readOnly = true)
    public Optional<User> findById(UUID id) {
        return users.findById(id);
    }

    @Transactional(readOnly = true)
    public User get(UUID id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("User not found"));
    }

    @Transactional(readOnly = true)
    public Map<UUID, UserContact> contactsOf(Collection<UUID> ids) {
        return users.findAllById(ids).stream().collect(Collectors.toMap(User::getId, UserContact::from));
    }

    @Transactional(readOnly = true)
    public Map<UUID, String> namesOf(Set<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return users.findAllById(ids).stream()
                .filter(user -> user.getName() != null)
                .collect(Collectors.toMap(User::getId, User::getName));
    }

    @Transactional
    public User updateProfile(UUID id, UpdateProfileRequest request) {
        User user = get(id);
        if (request.name() != null) {
            String name = request.name().trim();
            user.setName(name.isEmpty() ? null : name);
        }
        if (request.locale() != null) {
            user.setLocale(request.locale());
        }
        return user;
    }

    @Transactional(readOnly = true)
    public long countCustomers() {
        return users.countByRole(Role.CUSTOMER);
    }
}
