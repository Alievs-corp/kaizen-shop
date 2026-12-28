package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.RateLimiter;
import az.kaizenshop.promotion.CertificateSaleDtos.CertificateCode;
import az.kaizenshop.promotion.CertificateSaleDtos.CertificatesSold;
import az.kaizenshop.promotion.CertificateSaleDtos.OwnCertificate;
import az.kaizenshop.promotion.CertificateSaleDtos.PurchaseRequest;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CertificatePurchaseService {

    private static final int MAX_NEW = 10;
    private static final Duration WINDOW = Duration.ofHours(1);
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"));

    private final CertificatePurchaseRepository purchases;
    private final GiftCertificateRepository certificates;
    private final CertificateSaleService sales;
    private final CertificateVault vault;
    private final RateLimiter limiter;

    public CertificatePurchaseService(
            CertificatePurchaseRepository purchases,
            GiftCertificateRepository certificates,
            CertificateSaleService sales,
            CertificateVault vault,
            RateLimiter limiter) {
        this.purchases = purchases;
        this.certificates = certificates;
        this.sales = sales;
        this.vault = vault;
        this.limiter = limiter;
    }

    @Transactional
    public UUID place(UUID userId, PurchaseRequest request) {
        if (!sales.offers(request.amount(), request.validMonths())) {
            throw ApiException.conflict("This certificate is not on sale any more");
        }
        CertificatePurchase earlier = purchases.findById(request.requestId()).orElse(null);
        if (earlier != null) {
            boolean same = earlier.getUserId().equals(userId)
                    && earlier.getAmount().compareTo(request.amount()) == 0
                    && Objects.equals(earlier.getValidMonths(), request.validMonths());
            if (!same) {
                throw ApiException.conflict("This request was already used for another purchase");
            }
            return earlier.getId();
        }
        if (certificates.existsById(request.requestId())) {
            throw ApiException.conflict("This request was already used for another purchase");
        }
        limiter.check("certificate-purchase:" + userId, MAX_NEW, WINDOW);
        CertificatePurchase purchase = new CertificatePurchase();
        purchase.setId(request.requestId());
        purchase.setUserId(userId);
        purchase.setAmount(Money.of(request.amount()));
        purchase.setValidMonths(request.validMonths());
        return purchases.saveAndFlush(purchase).getId();
    }

    @Transactional(readOnly = true)
    public PageResponse<OwnCertificate> list(UUID userId, Integer page, Integer size) {
        Page<CertificatePurchase> found = purchases.findByUserIdAndStatusNot(
                userId, PurchaseStatus.PENDING_PAYMENT, PageResponse.request(page, size, NEWEST));
        Map<UUID, GiftCertificate> issued =
                certificates.findAllById(found.map(CertificatePurchase::getId).getContent()).stream()
                        .collect(Collectors.toMap(GiftCertificate::getId, Function.identity()));
        return PageResponse.of(found, purchase -> OwnCertificate.from(purchase, issued.get(purchase.getId())));
    }

    @Transactional(readOnly = true)
    public OwnCertificate get(UUID userId, UUID id) {
        return OwnCertificate.from(own(userId, id), certificates.findById(id).orElse(null));
    }

    @Transactional(readOnly = true)
    public CertificateCode code(UUID userId, UUID id) {
        CertificatePurchase purchase = own(userId, id);
        if (purchase.getStatus() != PurchaseStatus.PAID) {
            throw ApiException.conflict("This certificate has no code to show");
        }
        return new CertificateCode(OfferCodes.grouped(vault.open(id, purchase.getSealedCode())));
    }

    @Transactional(readOnly = true)
    public CertificatesSold sold(Instant from, Instant to) {
        return new CertificatesSold(
                purchases.countByPaidAtGreaterThanEqualAndPaidAtLessThan(from, to),
                Money.of(purchases.sumPaid(from, to)));
    }

    private CertificatePurchase own(UUID userId, UUID id) {
        return purchases.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Gift certificate not found"));
    }
}
