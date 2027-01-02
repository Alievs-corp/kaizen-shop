package az.kaizenshop.user;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.auth.PhoneNumbers;
import az.kaizenshop.auth.SessionService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.Permission;
import az.kaizenshop.security.Role;
import az.kaizenshop.user.AdminStaffDtos.StaffCreate;
import az.kaizenshop.user.AdminStaffDtos.StaffMember;
import az.kaizenshop.user.AdminStaffDtos.StaffUpdate;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminStaffService {

    private static final String ENTITY = "User";
    private static final Set<Role> STAFF_ROLES = Set.of(Role.STAFF, Role.ADMIN);
    private static final Sort BY_NAME = Sort.by("name", "phone");
    private static final Map<String, String> COLUMNS = Map.of(
            "name", "name", "phone", "phone", "role", "role", "status", "status", "created", "createdAt");

    private final UserRepository users;
    private final SessionService sessions;
    private final AuditService audit;

    public AdminStaffService(UserRepository users, SessionService sessions, AuditService audit) {
        this.users = users;
        this.sessions = sessions;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<StaffMember> list(
            String query, Role role, UserStatus status, String sort, Integer page, Integer size) {
        return PageResponse.of(
                users.findAll(
                        matching(query, role, status),
                        PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, BY_NAME))),
                StaffMember::from);
    }

    @Transactional(readOnly = true)
    public StaffMember get(UUID id) {
        return StaffMember.from(find(id));
    }

    @Transactional
    public StaffMember create(UUID actorId, StaffCreate request) {
        requireActiveAdmin(actorId);
        requireStaffRole(request.role());
        String phone = PhoneNumbers.normalize(request.phone());
        User user = users.findByLoginPhone(phone).orElse(null);
        StaffMember before = null;
        if (user == null) {
            user = new User();
            user.signInByPhone(phone);
        } else {
            requirePromotable(user);
            before = StaffMember.from(user);
        }
        user.setName(request.name().trim());
        grant(user, request.role(), request.permissions());
        StaffMember after = StaffMember.from(users.saveAndFlush(user));
        audit.record("STAFF_CREATE", ENTITY, after.id(), before, after);
        return after;
    }

    @Transactional
    public UserContact promoteToSeller(UUID actorId, String phone) {
        requireActiveAdmin(actorId);
        User user = users.findByLoginPhone(phone).orElse(null);
        if (user == null) {
            user = new User();
            user.signInByPhone(phone);
        } else {
            requirePromotable(user);
        }
        grant(user, Role.SELLER, Set.of());
        return UserContact.from(users.saveAndFlush(user));
    }

    @Transactional
    public StaffMember update(UUID actorId, UUID id, StaffUpdate request) {
        requireOther(actorId, id);
        requireActiveAdmin(actorId);
        requireStaffRole(request.role());
        User user = find(id);
        StaffMember before = StaffMember.from(user);
        user.setName(request.name().trim());
        user.setStatus(request.status());
        grant(user, request.role(), request.permissions());
        if (request.status() == UserStatus.BLOCKED) {
            sessions.closeAll(id);
        }
        StaffMember after = StaffMember.from(user);
        if (!after.equals(before)) {
            audit.record("STAFF_UPDATE", ENTITY, id, before, after);
        }
        return after;
    }

    @Transactional
    public void remove(UUID actorId, UUID id) {
        requireOther(actorId, id);
        requireActiveAdmin(actorId);
        User user = find(id);
        StaffMember before = StaffMember.from(user);
        grant(user, Role.CUSTOMER, Set.of());
        audit.record("STAFF_REMOVE", ENTITY, id, before, StaffMember.from(user));
    }

    private void requireActiveAdmin(UUID actorId) {
        if (users.lockActiveAdmins().stream().noneMatch(admin -> admin.getId().equals(actorId))) {
            throw ApiException.forbidden("Access denied");
        }
    }

    private User find(UUID id) {
        return users.findById(id)
                .filter(user -> STAFF_ROLES.contains(user.getRole()))
                .orElseThrow(() -> ApiException.notFound("Staff member not found"));
    }

    private static void requireOther(UUID actorId, UUID id) {
        if (actorId.equals(id)) {
            throw ApiException.conflict("You cannot change your own access");
        }
    }

    private static void requireStaffRole(Role role) {
        if (!STAFF_ROLES.contains(role)) {
            throw ApiException.invalid("role", "Choose STAFF or ADMIN");
        }
    }

    private static void requirePromotable(User user) {
        if (user.getRole() != Role.CUSTOMER) {
            throw ApiException.conflict("This phone number already belongs to a staff or seller account");
        }
        if (user.getStatus() == UserStatus.BLOCKED) {
            throw ApiException.conflict("This account is blocked");
        }
    }

    private static void grant(User user, Role role, Set<Permission> permissions) {
        user.setRole(role);
        Set<Permission> granted = role == Role.STAFF && permissions != null ? permissions : Set.of();
        user.getPermissions().retainAll(granted);
        user.getPermissions().addAll(granted);
    }

    private static Specification<User> matching(String query, Role role, UserStatus status) {
        return (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(root.get("role").in(STAFF_ROLES));
            if (role != null) {
                predicates.add(cb.equal(root.get("role"), role));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            UserSearch.matching(root, cb, query).ifPresent(predicates::add);
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
