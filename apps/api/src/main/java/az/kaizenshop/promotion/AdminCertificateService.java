package az.kaizenshop.promotion;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.promotion.AdminPromotionDtos.AdminCertificate;
import az.kaizenshop.promotion.AdminPromotionDtos.AdminCertificateEntry;
import az.kaizenshop.promotion.AdminPromotionDtos.CertificateRequest;
import az.kaizenshop.promotion.AdminPromotionDtos.IssuedCertificate;
import jakarta.persistence.criteria.Predicate;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminCertificateService {

    private static final String ENTITY = "GiftCertificate";
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"));
    private static final Map<String, String> COLUMNS =
            Map.of("created", "createdAt", "amount", "amount", "balance", "balance", "expires", "expiresAt");

    private final GiftCertificateRepository certificates;
    private final CertificateEntryRepository entries;
    private final CertificatePurchaseRepository purchases;
    private final GiftCertificateService service;
    private final AuditService audit;
    private final Clock clock;

    public AdminCertificateService(
            GiftCertificateRepository certificates,
            CertificateEntryRepository entries,
            CertificatePurchaseRepository purchases,
            GiftCertificateService service,
            AuditService audit,
            Clock clock) {
        this.certificates = certificates;
        this.entries = entries;
        this.purchases = purchases;
        this.service = service;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminCertificate> list(
            String query, Boolean active, Boolean purchased, String sort, Integer page, Integer size) {
        Specification<GiftCertificate> matching = (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            if (purchased != null) {
                predicates.add(cb.equal(root.get("purchased"), purchased));
            }
            if (query != null && !query.isBlank()) {
                predicates.add(cb.or(
                        SearchText.matches(cb, root.get("note"), query),
                        SearchText.matches(cb, root.get("ending"), query)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        return PageResponse.of(
                certificates.findAll(
                        matching, PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, NEWEST))),
                AdminCertificate::from);
    }

    @Transactional(readOnly = true)
    public List<AdminCertificateEntry> entries(UUID id) {
        if (!certificates.existsById(id)) {
            throw missing();
        }
        return entries.findByCertificateIdOrderByCreatedAtAscIdAsc(id).stream()
                .map(AdminCertificateEntry::from)
                .toList();
    }

    @Transactional
    public IssuedCertificate issue(CertificateRequest request) {
        requireFuture(request.expiresAt());
        if (certificates.existsById(request.requestId())) {
            throw ApiException.conflict("This certificate was already issued");
        }
        String code = service.issue(
                request.requestId(),
                request.amount(),
                request.expiresAt(),
                request.note() == null ? "" : request.note().strip(),
                null);
        AdminCertificate after = AdminCertificate.from(
                certificates.findById(request.requestId()).orElseThrow(AdminCertificateService::missing));
        audit.record("CERTIFICATE_ISSUE", ENTITY, after.id(), null, after);
        return new IssuedCertificate(OfferCodes.grouped(code), after);
    }

    @Transactional
    public AdminCertificate changeStatus(UUID id, boolean active) {
        GiftCertificate certificate = certificates.lockById(id).orElseThrow(AdminCertificateService::missing);
        requireMoneyKept(id);
        AdminCertificate before = AdminCertificate.from(certificate);
        certificate.setActive(active);
        certificates.flush();
        AdminCertificate after = AdminCertificate.from(certificate);
        audit.record("CERTIFICATE_STATUS", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public AdminCertificate changeExpiry(UUID id, Instant expiresAt) {
        requireFuture(expiresAt);
        GiftCertificate certificate = service.lock(id);
        requireMoneyKept(id);
        if (certificate.isPurchased() && endsEarlier(expiresAt, certificate.getExpiresAt())) {
            throw ApiException.invalid("expiresAt", "The time of a bought certificate cannot be shortened");
        }
        AdminCertificate before = AdminCertificate.from(certificate);
        certificate.setExpiresAt(expiresAt);
        certificates.flush();
        AdminCertificate after = AdminCertificate.from(certificate);
        audit.record("CERTIFICATE_EXPIRY", ENTITY, id, before, after);
        return after;
    }

    private void requireFuture(Instant expiresAt) {
        if (expiresAt != null && !expiresAt.isAfter(Instant.now(clock))) {
            throw ApiException.invalid("expiresAt", "Must be in the future");
        }
    }

    private void requireMoneyKept(UUID id) {
        if (purchases.existsByIdAndStatusIn(id, Set.of(PurchaseStatus.REFUNDING, PurchaseStatus.REFUNDED))) {
            throw ApiException.conflict("The money of this certificate was returned to the card");
        }
    }

    private static boolean endsEarlier(Instant next, Instant current) {
        return next != null && (current == null || next.isBefore(current));
    }

    private static ApiException missing() {
        return ApiException.notFound("Gift certificate not found");
    }
}
