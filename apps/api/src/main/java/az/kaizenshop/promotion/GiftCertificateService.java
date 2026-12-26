package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GiftCertificateService {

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
            post(certificate, used.getAmount().negate(), used.getUserId(), orderId, returnKey(orderId));
        }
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

    private static String returnKey(UUID orderId) {
        return "return:" + orderId;
    }
}
