package az.kaizenshop.seller;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.auth.PhoneNumbers;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.common.Slugs;
import az.kaizenshop.security.Role;
import az.kaizenshop.seller.SellerAccountDtos.SellerAccount;
import az.kaizenshop.seller.SellerDtos.AdminSeller;
import az.kaizenshop.seller.SellerDtos.SellerCreate;
import az.kaizenshop.seller.SellerDtos.SellerUpdate;
import az.kaizenshop.user.AdminStaffService;
import az.kaizenshop.user.UserContact;
import az.kaizenshop.user.UserService;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminSellerService {

    private static final String ENTITY = "Seller";
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"));
    private static final Map<String, String> COLUMNS =
            Map.of("name", "name", "created", "createdAt", "products", "productCount");

    private final SellerRepository sellers;
    private final AdminStaffService accounts;
    private final UserService users;
    private final SellerAccountService balances;
    private final AuditService audit;

    public AdminSellerService(
            SellerRepository sellers,
            AdminStaffService accounts,
            UserService users,
            SellerAccountService balances,
            AuditService audit) {
        this.sellers = sellers;
        this.accounts = accounts;
        this.users = users;
        this.balances = balances;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminSeller> list(String query, Boolean active, String sort, Integer page, Integer size) {
        Set<UUID> owners = query == null || query.isBlank() ? Set.of() : users.idsWith(Role.SELLER, query);
        Page<Seller> found = sellers.findAll(
                matching(query, owners, active),
                PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, NEWEST)));
        Map<UUID, UserContact> contacts = users.contactsOf(
                found.stream().map(Seller::getOwnerId).filter(Objects::nonNull).toList());
        Map<UUID, SellerAccount> money =
                balances.accounts(found.stream().map(Seller::getId).toList());
        return PageResponse.of(
                found,
                seller -> AdminSeller.from(
                        seller,
                        seller.getOwnerId() == null ? null : contacts.get(seller.getOwnerId()),
                        money.get(seller.getId()).available()));
    }

    @Transactional(readOnly = true)
    public AdminSeller get(UUID id) {
        return view(find(id));
    }

    @Transactional
    public AdminSeller create(UUID actorId, SellerCreate request) {
        UserContact owner = accounts.promoteToSeller(actorId, phone(request.phone()));
        Seller seller = new Seller();
        seller.setOwnerId(owner.id());
        seller.setName(request.name().trim());
        seller.setCommissionPercent(Money.nullable(request.commissionPercent()));
        seller.setSlug(Slugs.unique(seller.getName(), sellers::existsBySlug));
        AdminSeller after = AdminSeller.from(sellers.saveAndFlush(seller), owner, Money.zero());
        audit.record("SELLER_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminSeller update(UUID id, SellerUpdate request) {
        Seller seller = find(id);
        AdminSeller before = view(seller);
        seller.setName(request.name().trim());
        seller.setActive(request.active());
        seller.setCommissionPercent(Money.nullable(request.commissionPercent()));
        sellers.flush();
        AdminSeller after = view(seller);
        if (!after.equals(before)) {
            audit.record("SELLER_UPDATE", ENTITY, id, before, after);
        }
        return after;
    }

    private AdminSeller view(Seller seller) {
        UUID owner = seller.getOwnerId();
        return AdminSeller.from(
                seller,
                owner == null ? null : users.contactsOf(Set.of(owner)).get(owner),
                balances.account(seller.getId()).available());
    }

    private Seller find(UUID id) {
        return sellers.findById(id).orElseThrow(() -> ApiException.notFound("Seller not found"));
    }

    private static String phone(String raw) {
        try {
            return PhoneNumbers.normalize(raw);
        } catch (ApiException e) {
            throw ApiException.invalid("phone", e.getMessage());
        }
    }

    private static Specification<Seller> matching(String query, Set<UUID> owners, Boolean active) {
        return (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (active != null) {
                predicates.add(active
                        ? cb.equal(root.get("status"), SellerStatus.ACTIVE)
                        : cb.notEqual(root.get("status"), SellerStatus.ACTIVE));
            }
            if (query != null && !query.isBlank()) {
                Predicate name = SearchText.matches(cb, root.get("name"), query);
                predicates.add(owners.isEmpty() ? name : cb.or(name, root.get("ownerId").in(owners)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
