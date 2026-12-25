package az.kaizenshop.user;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.security.Role;
import jakarta.persistence.criteria.Predicate;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private static final int MAX_MATCHES = 500;
    private static final int MIN_PHONE_DIGITS = 3;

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
    public Map<UUID, String> namesOf(Set<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return users.findAllById(ids).stream()
                .filter(user -> user.getName() != null)
                .collect(Collectors.toMap(User::getId, User::getName));
    }

    @Transactional(readOnly = true)
    public Map<UUID, UserContact> contactsOf(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return users.findAllById(ids).stream().collect(Collectors.toMap(User::getId, UserContact::from));
    }

    @Transactional(readOnly = true)
    public Set<UUID> idsMatching(String query) {
        String digits = query.replaceAll("\\D", "");
        Specification<User> matching = (root, criteria, cb) -> {
            Predicate name = cb.like(SearchText.folded(cb, root.get("name")), SearchText.contains(query));
            return digits.length() < MIN_PHONE_DIGITS
                    ? name
                    : cb.or(name, cb.like(root.get("phone"), "%" + digits + "%"));
        };
        return users.findAll(matching, PageRequest.of(0, MAX_MATCHES, Sort.by("id"))).stream()
                .map(User::getId)
                .collect(Collectors.toSet());
    }

    @Transactional(readOnly = true)
    public List<UserContact> staff() {
        return users
                .findByRoleInAndStatusOrderByNameAscPhoneAsc(List.of(Role.STAFF, Role.ADMIN), UserStatus.ACTIVE)
                .stream()
                .map(UserContact::from)
                .toList();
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
