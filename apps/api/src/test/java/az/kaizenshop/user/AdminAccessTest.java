package az.kaizenshop.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

class AdminAccessTest extends ApiTest {

    private static final String PHONE = "+994501112233";

    @Autowired
    private UserRepository users;

    @Autowired
    private UserService profiles;

    @Autowired
    private AuditService audit;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void aProfileSaveDoesNotUndoARemovalThatHappenedMeanwhile() {
        UUID id = UUID.randomUUID();
        accessToken(id, Role.ADMIN);
        TransactionTemplate separately = new TransactionTemplate(transactionManager);
        separately.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

        new TransactionTemplate(transactionManager).executeWithoutResult(outer -> {
            users.findById(id).orElseThrow();
            separately.executeWithoutResult(inner -> jdbc.update(
                    "update users set role = 'CUSTOMER', status = 'BLOCKED' where id = ?", id));
            profiles.updateProfile(id, new UpdateProfileRequest("Leyla", null, null));
        });

        assertThat(account(id))
                .containsEntry("name", "Leyla")
                .containsEntry("role", "CUSTOMER")
                .containsEntry("status", "BLOCKED");
    }

    @Test
    void aRestartDoesNotBringBackARemovedAdministrator() {
        UUID removed = customer();
        accessToken(UUID.randomUUID(), Role.ADMIN);

        seed();

        assertThat(account(removed)).containsEntry("role", "CUSTOMER");
        assertThat(count("audit_logs")).isZero();
    }

    @Test
    void theConfiguredPhoneBecomesAdministratorWhenThereIsNone() {
        UUID customer = customer();

        seed();

        assertThat(account(customer)).containsEntry("role", "ADMIN");
        assertThat(count("audit_logs")).isEqualTo(1);
    }

    private UUID customer() {
        UUID id = UUID.randomUUID();
        accessToken(id, Role.CUSTOMER);
        jdbc.update("update users set phone = ?, login_phone = ? where id = ?", PHONE, PHONE, id);
        return id;
    }

    private void seed() {
        AppProperties.Admin admin = mock();
        when(admin.phone()).thenReturn(PHONE);
        when(admin.name()).thenReturn("Administrator");
        AppProperties properties = mock();
        when(properties.admin()).thenReturn(admin);
        AdminSeeder seeder = new AdminSeeder(users, audit, properties);
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> seeder.run(null));
    }

    private Map<String, Object> account(UUID id) {
        return jdbc.queryForMap("select name, role, status from users where id = ?", id);
    }
}
