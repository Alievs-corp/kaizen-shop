package az.kaizenshop.user;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.auth.PhoneNumbers;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.security.Role;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(1)
public class AdminSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final UserRepository users;
    private final AuditService audit;
    private final AppProperties properties;

    public AdminSeeder(UserRepository users, AuditService audit, AppProperties properties) {
        this.users = users;
        this.audit = audit;
        this.properties = properties;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String configured = properties.admin().phone();
        if (configured == null
                || configured.isBlank()
                || users.existsByRoleAndStatus(Role.ADMIN, UserStatus.ACTIVE)) {
            return;
        }
        String phone = PhoneNumbers.normalize(configured);
        User existing = users.findByLoginPhone(phone).orElse(null);
        if (existing != null && existing.getRole() == Role.ADMIN) {
            return;
        }
        UserResponse before = existing == null ? null : UserResponse.from(existing);
        User admin = existing == null ? new User() : existing;
        if (existing == null) {
            admin.signInByPhone(phone);
            admin.setName(properties.admin().name());
        }
        admin.setRole(Role.ADMIN);
        User saved = users.save(admin);
        audit.record("ADMIN_SEED", "User", saved.getId(), before, UserResponse.from(saved));
        log.info("Admin account is ready for the configured phone");
    }
}
