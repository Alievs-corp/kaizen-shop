package az.kaizenshop.promotion;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.promotion.AdminPromotionDtos.AdminPromoCode;
import az.kaizenshop.promotion.AdminPromotionDtos.PromoCodeRequest;
import az.kaizenshop.user.UserContact;
import az.kaizenshop.user.UserService;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminPromoCodeService {

    private static final String ENTITY = "PromoCode";
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));
    private static final Map<String, String> COLUMNS =
            Map.of("created", "createdAt", "code", "code", "used", "usedCount", "ends", "endsAt");

    private final PromoCodeRepository codes;
    private final PromoRedemptionRepository redemptions;
    private final UserService users;
    private final AuditService audit;

    public AdminPromoCodeService(
            PromoCodeRepository codes,
            PromoRedemptionRepository redemptions,
            UserService users,
            AuditService audit) {
        this.codes = codes;
        this.redemptions = redemptions;
        this.users = users;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminPromoCode> list(
            String query, Boolean active, Boolean personal, String sort, Integer page, Integer size) {
        Specification<PromoCode> matching = (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            if (personal != null) {
                predicates.add(personal ? cb.isNotNull(root.get("userId")) : cb.isNull(root.get("userId")));
            }
            if (query != null && !query.isBlank()) {
                String pattern = SearchText.contains(query);
                predicates.add(cb.or(
                        cb.like(SearchText.folded(cb, root.get("code")), pattern),
                        cb.like(SearchText.folded(cb, root.get("note")), pattern)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        Page<PromoCode> found =
                codes.findAll(matching, PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, NEWEST)));
        Map<UUID, UserContact> customers = users.contactsOf(found.stream()
                .map(PromoCode::getUserId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet()));
        return PageResponse.of(
                found,
                code -> AdminPromoCode.from(
                        code, code.getUserId() == null ? null : customers.get(code.getUserId())));
    }

    @Transactional
    public AdminPromoCode create(PromoCodeRequest request) {
        PromoCode code = new PromoCode();
        apply(code, request);
        codes.saveAndFlush(code);
        audit.record("PROMO_CODE_CREATE", ENTITY, code.getId(), null, AdminPromoCode.from(code, null));
        return row(code);
    }

    @Transactional
    public AdminPromoCode update(UUID id, PromoCodeRequest request) {
        PromoCode code = lock(id);
        AdminPromoCode before = AdminPromoCode.from(code, null);
        apply(code, request);
        codes.flush();
        audit.record("PROMO_CODE_UPDATE", ENTITY, id, before, AdminPromoCode.from(code, null));
        return row(code);
    }

    @Transactional
    public void delete(UUID id) {
        PromoCode code = lock(id);
        if (redemptions.existsByCodeId(id)) {
            throw ApiException.conflict("Promo code was used, switch it off instead");
        }
        AdminPromoCode before = AdminPromoCode.from(code, null);
        codes.delete(code);
        codes.flush();
        audit.record("PROMO_CODE_DELETE", ENTITY, id, before, null);
    }

    private void apply(PromoCode code, PromoCodeRequest request) {
        Discounts.validate(request.discountType(), request.discountValue());
        Discounts.validatePeriod(request.startsAt(), request.endsAt());
        String wanted = OfferCodes.normalize(request.code());
        codes.findByCode(wanted)
                .filter(other -> !other.getId().equals(code.getId()))
                .ifPresent(other -> {
                    throw ApiException.invalid("code", "This code is already in use");
                });
        if (request.userId() != null && users.findById(request.userId()).isEmpty()) {
            throw ApiException.invalid("userId", "Customer not found");
        }
        code.setCode(wanted);
        code.setNote(request.note() == null ? "" : request.note().strip());
        code.setUserId(request.userId());
        code.setDiscountType(request.discountType());
        code.setDiscountValue(Money.of(request.discountValue()));
        code.setMaxDiscount(Money.nullable(request.maxDiscount()));
        code.setMinTotal(Money.of(request.minTotal()));
        code.setWithCampaigns(request.withCampaigns());
        code.setStartsAt(request.startsAt());
        code.setEndsAt(request.endsAt());
        code.setMaxUses(request.maxUses());
        code.setMaxUsesPerUser(request.maxUsesPerUser());
        code.setActive(request.active());
    }

    private AdminPromoCode row(PromoCode code) {
        UserContact customer = code.getUserId() == null
                ? null
                : users.contactsOf(Set.of(code.getUserId())).get(code.getUserId());
        return AdminPromoCode.from(code, customer);
    }

    private PromoCode lock(UUID id) {
        return codes.lockById(id).orElseThrow(() -> ApiException.notFound("Promo code not found"));
    }
}
