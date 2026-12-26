package az.kaizenshop.user;

import az.kaizenshop.common.SearchText;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.util.Optional;

final class UserSearch {

    private UserSearch() {
    }

    static Optional<Predicate> nameOrPhone(Root<User> root, CriteriaBuilder cb, String query) {
        if (query == null || query.isBlank()) {
            return Optional.empty();
        }
        Predicate name = SearchText.matches(cb, root.get("name"), query);
        String digits = query.replaceAll("\\D", "").replaceFirst("^0+", "");
        return Optional.of(digits.isEmpty() ? name : cb.or(name, cb.like(root.get("phone"), "%" + digits + "%")));
    }
}
