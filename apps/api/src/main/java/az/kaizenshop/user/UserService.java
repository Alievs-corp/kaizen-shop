package az.kaizenshop.user;

import az.kaizenshop.auth.PhoneNumbers;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.security.AccountGrant;
import az.kaizenshop.security.Permission;
import az.kaizenshop.security.Role;
import jakarta.persistence.criteria.Predicate;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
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
    public User findOrCreateByPhone(String phone, String language) {
        return users.findByLoginPhone(phone).orElseGet(() -> {
            User user = new User();
            user.signInByPhone(phone);
            user.setLocale(language);
            return users.save(user);
        });
    }

    @Transactional
    public User createWithEmail(String email, String passwordHash, String language) {
        if (users.existsByEmail(email)) {
            throw ApiException.conflict("This email is already registered");
        }
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordHash);
        user.setLocale(language);
        return users.save(user);
    }

    @Transactional(readOnly = true)
    public Optional<User> findByEmail(String email) {
        return users.findByEmail(email);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void completeProfile(UUID id, String name, String phone) {
        User user = get(id);
        if (user.getName() == null) {
            user.setName(name);
        }
        if (user.getPhone() == null) {
            user.setPhone(phone);
        }
    }

    @Transactional(readOnly = true)
    public Optional<User> findById(UUID id) {
        return users.findById(id);
    }

    @Transactional(readOnly = true)
    public Optional<AccountGrant> grantOf(UUID id) {
        return users.findById(id)
                .filter(user -> user.getStatus() == UserStatus.ACTIVE)
                .map(user -> new AccountGrant(user.getRole(), user.effectivePermissions()));
    }

    @Transactional(readOnly = true)
    public UserResponse profile(UUID id) {
        return UserResponse.from(get(id));
    }

    @Transactional(readOnly = true)
    public User get(UUID id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("User not found"));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void lock(UUID id) {
        users.lockById(id).orElseThrow(() -> ApiException.notFound("User not found"));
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
            Predicate name = cb.or(
                    SearchText.matches(cb, root.get("name"), query), UserSearch.email(root, cb, query));
            return digits.length() < MIN_PHONE_DIGITS
                    ? name
                    : cb.or(name, cb.like(root.get("phone"), "%" + digits + "%"));
        };
        return users.findAll(matching, PageRequest.of(0, MAX_MATCHES, Sort.by("id"))).stream()
                .map(User::getId)
                .collect(Collectors.toSet());
    }

    @Transactional(readOnly = true)
    public Set<UUID> idsWith(Role role, String query) {
        Specification<User> matching = (root, criteria, cb) -> cb.and(
                cb.equal(root.get("role"), role),
                UserSearch.matching(root, cb, query).orElseGet(cb::conjunction));
        return users.findAll(matching, PageRequest.of(0, MAX_MATCHES, Sort.by("id"))).stream()
                .map(User::getId)
                .collect(Collectors.toSet());
    }

    @Transactional(readOnly = true)
    public List<UserContact> staffWith(Permission permission) {
        return users.findActiveStaffWith(permission).stream().map(UserContact::from).toList();
    }

    @Transactional
    public UserResponse updateProfile(UUID id, UpdateProfileRequest request) {
        User user = get(id);
        if (request.name() != null) {
            String name = request.name().trim();
            user.setName(name.isEmpty() ? null : name);
        }
        if (request.phone() != null) {
            changePhone(user, request.phone());
        }
        if (request.locale() != null) {
            user.setLocale(request.locale());
        }
        return UserResponse.from(user);
    }

    private static void changePhone(User user, String raw) {
        String phone = raw.isBlank() ? null : PhoneNumbers.normalize("phone", raw);
        if (Objects.equals(phone, user.getPhone())) {
            return;
        }
        if (user.getLoginPhone() != null) {
            throw ApiException.invalid("phone", "This number is used to sign in");
        }
        user.setPhone(phone);
    }

    @Transactional(readOnly = true)
    public long countCustomers() {
        return users.countByRole(Role.CUSTOMER);
    }
}
