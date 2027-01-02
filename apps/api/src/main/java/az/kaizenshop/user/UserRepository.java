package az.kaizenshop.user;

import az.kaizenshop.security.Permission;
import az.kaizenshop.security.Role;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, UUID>, JpaSpecificationExecutor<User> {

    Optional<User> findByLoginPhone(String loginPhone);

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> lockById(@Param("id") UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.role = ADMIN and u.status = ACTIVE order by u.id")
    List<User> lockActiveAdmins();

    @Query("select u from User u where u.status = ACTIVE and (u.role = ADMIN "
            + "or (u.role = STAFF and :permission member of u.permissions)) order by u.name, u.phone")
    List<User> findActiveStaffWith(@Param("permission") Permission permission);

    long countByRole(Role role);

    boolean existsByRoleAndStatus(Role role, UserStatus status);
}
