package az.kaizenshop.security;

import java.util.Set;

public record AccountGrant(Role role, Set<Permission> permissions) {
}
