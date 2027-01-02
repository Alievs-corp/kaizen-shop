package az.kaizenshop.user;

import az.kaizenshop.common.SearchText;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.util.Locale;
import java.util.Optional;

final class UserSearch {

    private UserSearch() {
    }

    static Optional<Predicate> matching(Root<User> root, CriteriaBuilder cb, String query) {
        if (query == null || query.isBlank()) {
            return Optional.empty();
        }
        Predicate name = cb.or(SearchText.matches(cb, root.get("name"), query), email(root, cb, query));
        String digits = query.replaceAll("\\D", "").replaceFirst("^0+", "");
        return Optional.of(digits.isEmpty() ? name : cb.or(name, cb.like(root.get("phone"), "%" + digits + "%")));
    }

    static Predicate email(Root<User> root, CriteriaBuilder cb, String query) {
        return cb.gt(cb.locate(root.get("email"), query.trim().toLowerCase(Locale.ROOT)), 0);
    }
}
