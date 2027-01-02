package az.kaizenshop.user;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.Role;
import az.kaizenshop.user.AdminCustomerDtos.CustomerDetail;
import az.kaizenshop.user.AdminCustomerDtos.CustomerRow;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AdminCustomerService {

    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));
    private static final Map<String, String> COLUMNS =
            Map.of("name", "name", "phone", "phone", "email", "email", "status", "status", "created", "createdAt");

    private final UserRepository users;
    private final AddressService addresses;

    public AdminCustomerService(UserRepository users, AddressService addresses) {
        this.users = users;
        this.addresses = addresses;
    }

    public PageResponse<CustomerRow> list(String query, UserStatus status, String sort, Integer page, Integer size) {
        return PageResponse.of(
                users.findAll(
                        matching(query, status),
                        PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, NEWEST))),
                CustomerRow::from);
    }

    public CustomerDetail get(UUID id) {
        User customer = users.findById(id)
                .filter(user -> user.getRole() == Role.CUSTOMER)
                .orElseThrow(() -> ApiException.notFound("Customer not found"));
        return CustomerDetail.from(customer, addresses.list(id));
    }

    private static Specification<User> matching(String query, UserStatus status) {
        return (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("role"), Role.CUSTOMER));
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            UserSearch.matching(root, cb, query).ifPresent(predicates::add);
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
