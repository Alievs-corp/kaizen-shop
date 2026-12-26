package az.kaizenshop.promotion;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.Money;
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
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminCertificateService {

    private static final String ENTITY = "GiftCertificate";
    private static final int CODE_LENGTH = 16;
    private static final int ENDING_LENGTH = 4;
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"));
    private static final Map<String, String> COLUMNS =
            Map.of("created", "createdAt", "amount", "amount", "balance", "balance", "expires", "expiresAt");

    private final GiftCertificateRepository certificates;
    private final CertificateEntryRepository entries;
    private final GiftCertificateService service;
    private final AuditService audit;
    private final Clock clock;

    public AdminCertificateService(
            GiftCertificateRepository certificates,
            CertificateEntryRepository entries,
            GiftCertificateService service,
            AuditService audit,
            Clock clock) {
        this.certificates = certificates;
        this.entries = entries;
        this.service = service;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminCertificate> list(String query, Boolean active, String sort, Integer page, Integer size) {
        Specification<GiftCertificate> matching = (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            if (query != null && !query.isBlank()) {
                String pattern = SearchText.contains(query);
                predicates.add(cb.or(
                        cb.like(SearchText.folded(cb, root.get("note")), pattern),
                        cb.like(cb.lower(root.get("ending")), pattern)));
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
        if (request.expiresAt() != null && !request.expiresAt().isAfter(Instant.now(clock))) {
            throw ApiException.invalid("expiresAt", "Must be in the future");
        }
        if (certificates.existsById(request.requestId())) {
            throw ApiException.conflict("This certificate was already issued");
        }
        String code = OfferCodes.random(CODE_LENGTH);
        GiftCertificate certificate = new GiftCertificate();
        certificate.setId(request.requestId());
        certificate.setCodeHash(OfferCodes.hash(code));
        certificate.setEnding(code.substring(CODE_LENGTH - ENDING_LENGTH));
        certificate.setAmount(Money.of(request.amount()));
        certificate.setBalance(Money.zero());
        certificate.setExpiresAt(request.expiresAt());
        certificate.setNote(request.note() == null ? "" : request.note().strip());
        service.post(certificate, certificate.getAmount(), null, null, "issue:" + certificate.getId());
        AdminCertificate after = AdminCertificate.from(certificate);
        audit.record("CERTIFICATE_ISSUE", ENTITY, after.id(), null, after);
        return new IssuedCertificate(grouped(code), after);
    }

    @Transactional
    public AdminCertificate changeStatus(UUID id, boolean active) {
        GiftCertificate certificate = certificates.lockById(id).orElseThrow(AdminCertificateService::missing);
        AdminCertificate before = AdminCertificate.from(certificate);
        certificate.setActive(active);
        certificates.flush();
        AdminCertificate after = AdminCertificate.from(certificate);
        audit.record("CERTIFICATE_STATUS", ENTITY, id, before, after);
        return after;
    }

    private static String grouped(String code) {
        return code.replaceAll("(.{4})(?!$)", "$1-");
    }

    private static ApiException missing() {
        return ApiException.notFound("Gift certificate not found");
    }
}
