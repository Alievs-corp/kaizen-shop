package az.kaizenshop.security;

import java.util.Optional;
import java.util.UUID;

public interface AccountAccess {

    Optional<AccountGrant> find(UUID userId, UUID sessionId);
}
