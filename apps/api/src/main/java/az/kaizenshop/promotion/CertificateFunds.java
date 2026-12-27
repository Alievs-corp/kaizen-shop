package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiException;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(propagation = Propagation.MANDATORY)
public class CertificateFunds {

    private final CertificatePurchaseRepository purchases;
    private final GiftCertificateRepository certificates;
    private final GiftCertificateService service;
    private final CertificateVault vault;
    private final EntityManager entityManager;
    private final Clock clock;

    public CertificateFunds(
            CertificatePurchaseRepository purchases,
            GiftCertificateRepository certificates,
            GiftCertificateService service,
            CertificateVault vault,
            EntityManager entityManager,
            Clock clock) {
        this.purchases = purchases;
        this.certificates = certificates;
        this.service = service;
        this.vault = vault;
        this.entityManager = entityManager;
        this.clock = clock;
    }

    public record Purchase(UUID id, UUID userId, PurchaseStatus status, BigDecimal amount, boolean untouched) {
    }

    public Optional<Purchase> find(UUID id) {
        return purchases.findById(id).map(this::view);
    }

    public Purchase lock(UUID id) {
        return view(locked(id));
    }

    public Purchase lockOwn(UUID userId, UUID id) {
        if (purchases.findByIdAndUserId(id, userId).isEmpty()) {
            throw missing();
        }
        return lock(id);
    }

    public void markPaid(UUID id) {
        CertificatePurchase purchase = locked(id);
        Instant now = Instant.now(clock);
        String code = service.issue(
                id,
                purchase.getAmount(),
                CertificateSaleService.expiry(now, purchase.getValidMonths()),
                "",
                purchase.getUserId());
        purchase.setSealedCode(vault.seal(id, code));
        purchase.setStatus(PurchaseStatus.PAID);
        purchase.setPaidAt(now);
    }

    public void holdForRefund(UUID id) {
        CertificatePurchase purchase = locked(id);
        GiftCertificate certificate = service.lock(id);
        if (purchase.getStatus() != PurchaseStatus.PAID || !untouched(certificate)) {
            throw ApiException.conflict("Only an unused and active certificate can be refunded");
        }
        certificate.setActive(false);
        purchase.setStatus(PurchaseStatus.REFUNDING);
    }

    public void refunded(UUID id, UUID refundId) {
        CertificatePurchase purchase = locked(id);
        purchase.setStatus(PurchaseStatus.REFUNDED);
        purchase.setSealedCode(null);
        service.post(
                service.lock(id), purchase.getAmount().negate(), purchase.getUserId(), null, "card:" + refundId);
    }

    public void refundFailed(UUID id) {
        locked(id).setStatus(PurchaseStatus.PAID);
        service.lock(id).setActive(true);
    }

    private CertificatePurchase locked(UUID id) {
        CertificatePurchase purchase = purchases.lockById(id).orElseThrow(CertificateFunds::missing);
        entityManager.refresh(purchase);
        return purchase;
    }

    private Purchase view(CertificatePurchase purchase) {
        boolean untouched = certificates.findById(purchase.getId())
                .map(CertificateFunds::untouched)
                .orElse(false);
        return new Purchase(
                purchase.getId(), purchase.getUserId(), purchase.getStatus(), purchase.getAmount(), untouched);
    }

    private static boolean untouched(GiftCertificate certificate) {
        return certificate.isActive() && certificate.getBalance().compareTo(certificate.getAmount()) == 0;
    }

    private static ApiException missing() {
        return ApiException.notFound("Gift certificate not found");
    }
}
