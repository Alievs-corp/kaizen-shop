package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GiftCertificateService {

    private static final Duration TIME_AFTER_RETURN = Duration.ofDays(30);
    private static final int CODE_LENGTH = 16;
    private static final int ENDING_LENGTH = 4;

    private final GiftCertificateRepository certificates;
    private final CertificateEntryRepository entries;
    private final EntityManager entityManager;
    private final Clock clock;

    public GiftCertificateService(
            GiftCertificateRepository certificates,
            CertificateEntryRepository entries,
            EntityManager entityManager,
            Clock clock) {
        this.certificates = certificates;
        this.entries = entries;
        this.entityManager = entityManager;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public CertificateOutcome check(String code, BigDecimal due) {
        GiftCertificate found =
                certificates.findByCodeHash(OfferCodes.hash(code)).orElse(null);
        OfferProblem problem = found == null ? OfferProblem.UNKNOWN : problem(found);
        if (problem != null) {
            return CertificateOutcome.refused(problem);
        }
        BigDecimal balance = Money.of(found.getBalance());
        return new CertificateOutcome(found.getEnding(), balance, balance.min(due), null);
    }

    @Transactional
    public void redeem(UUID userId, UUID orderId, String code, BigDecimal amount) {
        if (amount.signum() <= 0) {
            throw ApiException.badRequest("Amount must be positive");
        }
        GiftCertificate certificate = certificates.lockByCodeHash(OfferCodes.hash(code))
                .orElseThrow(() -> ApiException.conflict("Gift certificate is no longer valid"));
        entityManager.refresh(certificate);
        CertificateEntry earlier = entries.findByKey(useKey(orderId)).orElse(null);
        if (earlier != null) {
            boolean same = earlier.getCertificateId().equals(certificate.getId())
                    && earlier.getAmount().negate().compareTo(amount) == 0
                    && !entries.existsByKey(returnKey(orderId));
            if (!same) {
                throw ApiException.conflict("Reference already used");
            }
            return;
        }
        if (problem(certificate) != null || certificate.getBalance().compareTo(amount) < 0) {
            throw ApiException.conflict("Gift certificate is no longer valid");
        }
        post(certificate, amount.negate(), userId, orderId, useKey(orderId));
    }

    @Transactional
    public void release(UUID orderId) {
        CertificateEntry used = entries.findByKey(useKey(orderId)).orElse(null);
        if (used == null) {
            return;
        }
        GiftCertificate certificate = certificates.lockById(used.getCertificateId()).orElseThrow();
        entityManager.refresh(certificate);
        if (!entries.existsByKey(returnKey(orderId))) {
            giveBack(certificate, used, used.getAmount().negate(), returnKey(orderId));
        }
    }

    @Transactional
    public BigDecimal refund(UUID orderId, UUID refundId, BigDecimal refundedTotal, BigDecimal paidTotal) {
        CertificateEntry used = entries.findByKey(useKey(orderId)).orElse(null);
        if (used == null) {
            return Money.zero();
        }
        GiftCertificate certificate = certificates.lockById(used.getCertificateId()).orElseThrow();
        entityManager.refresh(certificate);
        BigDecimal before = entries.findByOrderIdAndAmountGreaterThan(orderId, Money.zero()).stream()
                .map(CertificateEntry::getAmount)
                .reduce(Money.zero(), BigDecimal::add);
        BigDecimal amount =
                Money.part(used.getAmount().negate(), refundedTotal, paidTotal).subtract(before);
        if (amount.signum() > 0) {
            giveBack(certificate, used, amount, refundKey(refundId));
        }
        return amount;
    }

    @Transactional(readOnly = true)
    public BigDecimal refunded(UUID refundId) {
        return entries.findByKey(refundKey(refundId)).map(CertificateEntry::getAmount).orElse(Money.zero());
    }

    private void giveBack(GiftCertificate certificate, CertificateEntry used, BigDecimal amount, String key) {
        Instant usableUntil = Instant.now(clock).plus(TIME_AFTER_RETURN);
        if (certificate.getExpiresAt() != null && certificate.getExpiresAt().isBefore(usableUntil)) {
            certificate.setExpiresAt(usableUntil);
        }
        post(certificate, amount, used.getUserId(), used.getOrderId(), key);
    }

    String issue(UUID id, BigDecimal amount, Instant expiresAt, String note, UUID buyerId) {
        String code = OfferCodes.random(CODE_LENGTH);
        GiftCertificate certificate = new GiftCertificate();
        certificate.setId(id);
        certificate.setCodeHash(OfferCodes.hash(code));
        certificate.setEnding(code.substring(CODE_LENGTH - ENDING_LENGTH));
        certificate.setAmount(Money.of(amount));
        certificate.setBalance(Money.zero());
        certificate.setExpiresAt(expiresAt);
        certificate.setNote(note);
        certificate.setPurchased(buyerId != null);
        post(certificate, certificate.getAmount(), buyerId, null, "issue:" + id);
        return code;
    }

    GiftCertificate lock(UUID id) {
        GiftCertificate certificate = certificates.lockById(id)
                .orElseThrow(() -> ApiException.notFound("Gift certificate not found"));
        entityManager.refresh(certificate);
        return certificate;
    }

    void post(GiftCertificate certificate, BigDecimal amount, UUID userId, UUID orderId, String key) {
        certificate.setBalance(Money.of(certificate.getBalance().add(amount)));
        certificates.saveAndFlush(certificate);
        CertificateEntry entry = new CertificateEntry();
        entry.setCertificateId(certificate.getId());
        entry.setAmount(Money.of(amount));
        entry.setBalanceAfter(certificate.getBalance());
        entry.setUserId(userId);
        entry.setOrderId(orderId);
        entry.setKey(key);
        entries.saveAndFlush(entry);
    }

    private OfferProblem problem(GiftCertificate certificate) {
        if (!certificate.isActive()) {
            return OfferProblem.UNKNOWN;
        }
        if (certificate.getExpiresAt() != null && !Instant.now(clock).isBefore(certificate.getExpiresAt())) {
            return OfferProblem.EXPIRED;
        }
        return certificate.getBalance().signum() <= 0 ? OfferProblem.EMPTY : null;
    }

    private static String useKey(UUID orderId) {
        return "use:" + orderId;
    }

    private static String refundKey(UUID refundId) {
        return "refund:" + refundId;
    }

    private static String returnKey(UUID orderId) {
        return "return:" + orderId;
    }
}
