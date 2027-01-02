package az.kaizenshop.user;

import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.security.Permission;
import az.kaizenshop.security.Role;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.DynamicUpdate;

@Getter
@Setter
@Entity
@DynamicUpdate
@Table(name = "users")
public class User extends BaseEntity {

    @Column(length = 20)
    private String phone;

    @Column(name = "login_phone", unique = true, length = 20)
    private String loginPhone;

    @Column(unique = true, length = 254)
    private String email;

    @Column(name = "password_hash", length = 100)
    private String passwordHash;

    @Column(length = 120)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role = Role.CUSTOMER;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserStatus status = UserStatus.ACTIVE;

    @Column(nullable = false, length = 5)
    private String locale = LocalizedText.DEFAULT_LANGUAGE;

    @ElementCollection
    @CollectionTable(name = "user_permissions", joinColumns = @JoinColumn(name = "user_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "permission", nullable = false, length = 40)
    private Set<Permission> permissions = new HashSet<>();

    public void signInByPhone(String verified) {
        loginPhone = verified;
        phone = verified;
    }

    public Set<Permission> effectivePermissions() {
        return switch (role) {
            case ADMIN -> EnumSet.allOf(Permission.class);
            case STAFF -> Set.copyOf(permissions);
            case CUSTOMER, SELLER -> Set.of();
        };
    }
}
