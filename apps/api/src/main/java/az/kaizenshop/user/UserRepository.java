package az.kaizenshop.user;

import az.kaizenshop.security.Role;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface UserRepository extends JpaRepository<User, UUID>, JpaSpecificationExecutor<User> {

    Optional<User> findByPhone(String phone);

    List<User> findByRoleInAndStatusOrderByNameAscPhoneAsc(Collection<Role> roles, UserStatus status);

    long countByRole(Role role);
}
