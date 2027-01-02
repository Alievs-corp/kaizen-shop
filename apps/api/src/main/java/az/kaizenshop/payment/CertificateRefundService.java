package az.kaizenshop.payment;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.PlainText;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.payment.PaymentDtos.AdminPurchase;
import az.kaizenshop.payment.PaymentDtos.AdminRefund;
import az.kaizenshop.payment.PaymentDtos.CertificateRefundRequest;
import az.kaizenshop.promotion.CertificateFunds;
import az.kaizenshop.promotion.CertificateFunds.Purchase;
import az.kaizenshop.promotion.PurchaseStatus;
import az.kaizenshop.user.UserContact;
import az.kaizenshop.user.UserService;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class CertificateRefundService {

    private final PaymentRefundRepository refunds;
    private final PaymentRepository payments;
    private final RefundService sender;
    private final CertificateFunds certificates;
    private final UserService users;
    private final AuditService audit;
    private final TransactionTemplate transaction;
    private final Duration window;
    private final Clock clock;

    public CertificateRefundService(
            PaymentRefundRepository refunds,
            PaymentRepository payments,
            RefundService sender,
            CertificateFunds certificates,
            UserService users,
            AuditService audit,
            PlatformTransactionManager transactions,
            AppProperties properties,
            Clock clock) {
        this.refunds = refunds;
        this.payments = payments;
        this.sender = sender;
        this.certificates = certificates;
        this.users = users;
        this.audit = audit;
        this.transaction = new TransactionTemplate(transactions);
        this.window = properties.payments().refundWindow();
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public AdminPurchase view(UUID id) {
        Purchase purchase = certificates.find(id).orElse(null);
        Payment payment = paymentOf(id).orElse(null);
        if (purchase == null || payment == null) {
            return null;
        }
        List<PaymentRefund> found = refunds.findByPurchaseIdOrderByCreatedAtDesc(id);
        Map<UUID, String> names = users.namesOf(found.stream()
                .map(PaymentRefund::getActorId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet()));
        UserContact buyer = users.contactsOf(List.of(purchase.userId())).get(purchase.userId());
        return new AdminPurchase(
                purchase.status(),
                purchase.userId(),
                buyer == null ? null : buyer.name(),
                buyer == null ? null : buyer.phone(),
                buyer == null ? null : buyer.email(),
                payment.getPaidAt(),
                until(payment),
                purchase.status() == PurchaseStatus.PAID && purchase.untouched() && inTime(payment),
                found.stream()
                        .map(refund -> AdminRefund.from(
                                refund, refund.getActorId() == null ? null : names.get(refund.getActorId())))
                        .toList());
    }

    public void refund(UUID actorId, UUID id, CertificateRefundRequest request) {
        UUID refund = transaction.execute(status -> {
            Purchase purchase = certificates.lock(id);
            return refunds.findByPurchaseIdAndRequestId(id, request.requestId())
                    .map(PaymentRefund::getId)
                    .orElseGet(() -> create(actorId, purchase, request));
        });
        sender.send(refund);
    }

    private UUID create(UUID actorId, Purchase purchase, CertificateRefundRequest request) {
        Payment payment = paymentOf(purchase.id())
                .orElseThrow(() -> ApiException.conflict("The certificate has no payment to refund"));
        if (!inTime(payment)) {
            throw ApiException.conflict("Payriff returns money only for " + window.toDays() + " days");
        }
        String reason = PlainText.clean(request.reason());
        if (reason.isEmpty()) {
            throw ApiException.invalid("reason", "must not be blank");
        }
        certificates.holdForRefund(purchase.id());
        PaymentRefund refund = new PaymentRefund();
        refund.setPurchaseId(purchase.id());
        refund.setPaymentId(payment.getId());
        refund.setRequestId(request.requestId());
        refund.setKind(RefundKind.STAFF);
        refund.setMoney(purchase.amount());
        refund.setReason(reason);
        refund.setActorId(actorId);
        refund.setNextCheckAt(Instant.now(clock).plus(RefundService.IN_FLIGHT));
        refunds.saveAndFlush(refund);
        audit.record(
                "CERTIFICATE_REFUND",
                "GiftCertificate",
                purchase.id(),
                null,
                Map.of("refund", refund.getId(), "money", purchase.amount().toPlainString(), "reason", reason));
        return refund.getId();
    }

    private Optional<Payment> paymentOf(UUID purchaseId) {
        return payments.findFirstByPurchaseIdAndStatus(purchaseId, PaymentStatus.PAID);
    }

    private boolean inTime(Payment payment) {
        return until(payment).isAfter(Instant.now(clock));
    }

    private Instant until(Payment payment) {
        return payment.getPaidAt().plus(window);
    }
}
