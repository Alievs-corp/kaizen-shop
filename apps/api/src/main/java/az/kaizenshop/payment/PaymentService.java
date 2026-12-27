package az.kaizenshop.payment;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.order.OrderFunds;
import az.kaizenshop.order.OrderFunds.Funds;
import az.kaizenshop.order.OrderService;
import az.kaizenshop.order.OrderStatus;
import az.kaizenshop.payment.PaymentProvider.NewPayment;
import az.kaizenshop.payment.PaymentProvider.Page;
import az.kaizenshop.payment.PaymentProvider.Seen;
import az.kaizenshop.promotion.CertificateFunds;
import az.kaizenshop.promotion.CertificateFunds.Purchase;
import az.kaizenshop.promotion.CertificatePurchaseService;
import az.kaizenshop.promotion.CertificateSaleDtos.PurchaseRequest;
import az.kaizenshop.promotion.PurchaseStatus;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private static final Duration FIRST_CHECK = Duration.ofMinutes(1);
    private static final Duration OPENING = Duration.ofMinutes(2);
    private static final Duration ABANDONED = Duration.ofHours(24);
    private static final int SLOWDOWN = 10;
    private static final int BATCH = 50;
    private static final int MAX_FAILURES = 3;

    private final PaymentRepository payments;
    private final RefundService refunds;
    private final OrderFunds funds;
    private final OrderService orders;
    private final CertificateFunds certificates;
    private final CertificatePurchaseService purchases;
    private final PaymentProvider provider;
    private final TransactionTemplate transaction;
    private final String siteUrl;
    private final Clock clock;

    public PaymentService(
            PaymentRepository payments,
            RefundService refunds,
            OrderFunds funds,
            OrderService orders,
            CertificateFunds certificates,
            CertificatePurchaseService purchases,
            PaymentProvider provider,
            PlatformTransactionManager transactions,
            AppProperties properties,
            Clock clock) {
        this.payments = payments;
        this.refunds = refunds;
        this.funds = funds;
        this.orders = orders;
        this.certificates = certificates;
        this.purchases = purchases;
        this.provider = provider;
        this.transaction = new TransactionTemplate(transactions);
        this.siteUrl = properties.payments().siteUrl();
        this.clock = clock;
    }

    private record Subject(UUID orderId, UUID purchaseId) {

        static Subject of(Payment payment) {
            return new Subject(payment.getOrderId(), payment.getPurchaseId());
        }
    }

    private record Due(boolean waiting, boolean inTime, BigDecimal amount, String title) {
    }

    private record Attempt(Payment payment, String title) {
    }

    public String start(UUID userId, UUID orderId) {
        requireProvider();
        return start(userId, new Subject(orderId, null));
    }

    public String buyCertificate(UUID userId, PurchaseRequest request) {
        requireProvider();
        return start(userId, new Subject(null, purchases.place(userId, request)));
    }

    private void requireProvider() {
        if (!provider.available()) {
            throw ApiException.unavailable("Online payment is not available");
        }
    }

    private String start(UUID userId, Subject subject) {
        refreshOpen(userId, subject);
        Attempt attempt = transaction.execute(status -> prepare(userId, subject));
        Payment payment = attempt.payment();
        if (payment.getStatus() == PaymentStatus.PENDING) {
            return payment.getUrl();
        }
        Page page = open(attempt);
        boolean payable = transaction.execute(status -> opened(payment, page));
        if (!payable) {
            throw notPayable(subject);
        }
        return page.url();
    }

    public Payment confirm(UUID paymentId) {
        Payment payment = payments.findById(paymentId).orElseThrow(() -> ApiException.notFound("Payment not found"));
        try {
            check(payment);
        } catch (PaymentProviderException e) {
            log.warn("Payment {} could not be read: {}", paymentId, e.getMessage());
            throw ApiException.unavailable("The payment could not be checked, try again");
        }
        return payment;
    }

    public void reconcile() {
        int failures = 0;
        for (UUID id : payments.findDue(Instant.now(clock), PageRequest.of(0, BATCH))) {
            try {
                Payment payment = payments.findById(id).orElseThrow();
                postpone(payment);
                check(payment);
            } catch (PaymentProviderException e) {
                log.warn("Payment {} could not be read: {}", id, e.getMessage());
                failures++;
                if (failures == MAX_FAILURES) {
                    return;
                }
            } catch (RuntimeException e) {
                log.error("Payment {} could not be reconciled", id, e);
            }
        }
    }

    private void refreshOpen(UUID userId, Subject subject) {
        Optional<Payment> open = transaction.execute(status -> {
            lockOwn(userId, subject);
            return latest(subject, PaymentStatus.PENDING);
        });
        open.ifPresent(payment -> {
            try {
                check(payment);
            } catch (PaymentProviderException e) {
                log.warn("Payment {} could not be read: {}", payment.getId(), e.getMessage());
            }
        });
    }

    private Attempt prepare(UUID userId, Subject subject) {
        Due due = lockOwn(userId, subject);
        Instant now = Instant.now(clock);
        if (!due.waiting() || !due.inTime()) {
            throw notPayable(subject);
        }
        Optional<Payment> open = latest(subject, PaymentStatus.PENDING);
        if (open.isPresent()) {
            return new Attempt(open.get(), due.title());
        }
        latest(subject, PaymentStatus.STARTING).ifPresent(starting -> {
            if (starting.getCreatedAt().plus(OPENING).isAfter(now)) {
                throw ApiException.conflict("The payment page is already being opened");
            }
            starting.setStatus(PaymentStatus.FAILED);
        });
        Payment payment = new Payment();
        payment.setOrderId(subject.orderId());
        payment.setPurchaseId(subject.purchaseId());
        payment.setAmount(due.amount());
        payment.setNextCheckAt(now.plus(OPENING));
        return new Attempt(payments.saveAndFlush(payment), due.title());
    }

    private Page open(Attempt attempt) {
        Payment payment = attempt.payment();
        try {
            return provider.open(new NewPayment(
                    payment.getRequestId(),
                    Money.of(payment.getAmount()),
                    attempt.title(),
                    LocaleContextHolder.getLocale().getLanguage(),
                    siteUrl + "/api/payments/callback/" + payment.getId()));
        } catch (PaymentProviderException e) {
            log.warn("Payment {} could not be opened: {}", payment.getId(), e.getMessage());
            transaction.executeWithoutResult(status -> {
                lock(Subject.of(payment));
                payments.findById(payment.getId()).orElseThrow().setStatus(PaymentStatus.FAILED);
            });
            throw ApiException.unavailable("The payment page could not be opened, try again");
        }
    }

    private boolean opened(Payment attempt, Page page) {
        Due due = lock(Subject.of(attempt));
        Payment payment = payments.findById(attempt.getId()).orElseThrow();
        payment.setReference(page.reference());
        payment.setUrl(page.url());
        payment.setStatus(PaymentStatus.PENDING);
        payment.setNextCheckAt(Instant.now(clock).plus(FIRST_CHECK));
        return due.waiting();
    }

    private void check(Payment payment) {
        if (payment.getStatus().settled() || payment.getReference() == null) {
            return;
        }
        Seen seen = provider.read(payment.getReference());
        UUID unused = transaction.execute(status -> apply(Subject.of(payment), payment.getId(), seen));
        if (unused != null) {
            refunds.send(unused);
        }
    }

    private UUID apply(Subject subject, UUID paymentId, Seen seen) {
        Due due = lock(subject);
        Payment payment = payments.findById(paymentId).orElseThrow();
        if (payment.getStatus().settled()) {
            return null;
        }
        switch (seen.state()) {
            case PAID -> {
                return accept(due, payment, seen);
            }
            case FAILED -> payment.setStatus(PaymentStatus.FAILED);
            case REFUNDED, PARTIALLY_REFUNDED -> review(payment, seen);
            case WAITING -> {
                if (payment.getCreatedAt().plus(ABANDONED).isBefore(Instant.now(clock))) {
                    payment.setStatus(PaymentStatus.FAILED);
                }
            }
        }
        return null;
    }

    private UUID accept(Due due, Payment payment, Seen seen) {
        if (seen.amount().compareTo(payment.getAmount()) != 0 || !Money.CURRENCY.equals(seen.currency())) {
            review(payment, seen);
            return null;
        }
        payment.setPaidAt(Instant.now(clock));
        if (due.waiting()) {
            payment.setStatus(PaymentStatus.PAID);
            markPaid(Subject.of(payment));
            return null;
        }
        log.warn("Payment {} came when nothing was waiting for it", payment.getId());
        payment.setStatus(PaymentStatus.RETURNED);
        return refunds.returnUnused(payment);
    }

    private static void review(Payment payment, Seen seen) {
        log.error(
                "Payment {} needs a person: {} {} {}",
                payment.getId(),
                seen.state(),
                seen.amount(),
                seen.currency());
        payment.setStatus(PaymentStatus.REVIEW);
    }

    private void postpone(Payment seen) {
        transaction.executeWithoutResult(status -> {
            lock(Subject.of(seen));
            Payment payment = payments.findById(seen.getId()).orElseThrow();
            Instant now = Instant.now(clock);
            if (payment.getStatus() == PaymentStatus.STARTING) {
                payment.setStatus(PaymentStatus.FAILED);
                return;
            }
            Duration wait = Duration.between(payment.getCreatedAt(), now).dividedBy(SLOWDOWN);
            payment.setNextCheckAt(now.plus(wait.compareTo(FIRST_CHECK) > 0 ? wait : FIRST_CHECK));
        });
    }

    private Due lock(Subject subject) {
        return subject.orderId() != null
                ? due(funds.lock(subject.orderId()))
                : due(certificates.lock(subject.purchaseId()));
    }

    private Due lockOwn(UUID userId, Subject subject) {
        return subject.orderId() != null
                ? due(funds.lockOwn(userId, subject.orderId()))
                : due(certificates.lockOwn(userId, subject.purchaseId()));
    }

    private Due due(Funds order) {
        return new Due(
                order.status() == OrderStatus.PENDING_PAYMENT,
                order.reservedUntil().isAfter(Instant.now(clock)),
                order.total(),
                "Kaizen Shop " + order.number());
    }

    private static Due due(Purchase purchase) {
        return new Due(
                purchase.status() == PurchaseStatus.PENDING_PAYMENT,
                true,
                purchase.amount(),
                "Kaizen Shop gift certificate");
    }

    private Optional<Payment> latest(Subject subject, PaymentStatus status) {
        return subject.orderId() != null
                ? payments.findFirstByOrderIdAndStatus(subject.orderId(), status)
                : payments.findFirstByPurchaseIdAndStatus(subject.purchaseId(), status);
    }

    private void markPaid(Subject subject) {
        if (subject.orderId() != null) {
            orders.markPaid(subject.orderId());
        } else {
            certificates.markPaid(subject.purchaseId());
        }
    }

    private static ApiException notPayable(Subject subject) {
        return ApiException.conflict(
                (subject.orderId() != null ? "The order" : "The certificate") + " is not waiting for payment");
    }
}
