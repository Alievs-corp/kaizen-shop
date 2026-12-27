package az.kaizenshop.payment;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.cart.OfferRefund;
import az.kaizenshop.cart.OfferSettlement;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.PlainText;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.order.OrderFunds;
import az.kaizenshop.order.OrderFunds.Funds;
import az.kaizenshop.order.OrderFunds.FundsLine;
import az.kaizenshop.order.OrderStatus;
import az.kaizenshop.payment.PaymentDtos.AdminPayment;
import az.kaizenshop.payment.PaymentDtos.AdminRefund;
import az.kaizenshop.payment.PaymentDtos.OrderPayments;
import az.kaizenshop.payment.PaymentDtos.RefundItem;
import az.kaizenshop.payment.PaymentDtos.RefundRequest;
import az.kaizenshop.payment.PaymentDtos.Refundable;
import az.kaizenshop.payment.PaymentDtos.RefundableItem;
import az.kaizenshop.payment.PaymentProvider.Outcome;
import az.kaizenshop.payment.PaymentProvider.Seen;
import az.kaizenshop.payment.PaymentProvider.Sent;
import az.kaizenshop.payment.PaymentProvider.State;
import az.kaizenshop.promotion.CertificateFunds;
import az.kaizenshop.seller.SellerEarnings;
import az.kaizenshop.user.UserService;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class RefundService {

    private static final Logger log = LoggerFactory.getLogger(RefundService.class);
    static final Duration IN_FLIGHT = Duration.ofMinutes(2);
    private static final Duration RETRY = Duration.ofMinutes(10);
    private static final int MAX_PROBLEM = 500;
    private static final int BATCH = 50;

    private final PaymentRefundRepository refunds;
    private final PaymentRepository payments;
    private final OrderFunds funds;
    private final OfferSettlement settlement;
    private final SellerEarnings earnings;
    private final CertificateFunds certificates;
    private final PaymentProvider provider;
    private final UserService users;
    private final AuditService audit;
    private final TransactionTemplate transaction;
    private final Duration window;
    private final Clock clock;

    public RefundService(
            PaymentRefundRepository refunds,
            PaymentRepository payments,
            OrderFunds funds,
            OfferSettlement settlement,
            SellerEarnings earnings,
            CertificateFunds certificates,
            PaymentProvider provider,
            UserService users,
            AuditService audit,
            PlatformTransactionManager transactions,
            AppProperties properties,
            Clock clock) {
        this.refunds = refunds;
        this.payments = payments;
        this.funds = funds;
        this.settlement = settlement;
        this.earnings = earnings;
        this.certificates = certificates;
        this.provider = provider;
        this.users = users;
        this.audit = audit;
        this.transaction = new TransactionTemplate(transactions);
        this.window = properties.payments().refundWindow();
        this.clock = clock;
    }

    private record Left(BigDecimal goods, BigDecimal delivery) {
    }

    private record Plan(Left left, OfferRefund split) {
    }

    private record Claim(PaymentRefund refund, String reference) {
    }

    @Transactional(readOnly = true)
    public OrderPayments view(UUID orderId) {
        Funds order = funds.find(orderId);
        List<PaymentRefund> found = refunds.findByOrderIdOrderByCreatedAtDesc(orderId);
        Map<UUID, String> names = users.namesOf(found.stream()
                .map(PaymentRefund::getActorId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet()));
        Instant until = paymentOf(orderId).map(this::until).orElse(null);
        Left left = left(order, found);
        boolean open = refundable(order.status())
                && left.goods().add(left.delivery()).signum() > 0
                && (until == null || until.isAfter(Instant.now(clock)))
                && found.stream().noneMatch(RefundService::blocks);
        return new OrderPayments(
                payments.findByOrderIdOrderByCreatedAtDesc(orderId).stream()
                        .map(AdminPayment::from)
                        .toList(),
                found.stream()
                        .map(refund -> AdminRefund.from(
                                refund, refund.getActorId() == null ? null : names.get(refund.getActorId())))
                        .toList(),
                new Refundable(open, left.goods(), left.delivery(), until, refundableItems(order, found)));
    }

    public void refund(UUID actorId, UUID orderId, RefundRequest request) {
        BigDecimal goods = Money.of(request.goods());
        BigDecimal delivery = Money.of(request.delivery());
        UUID id = UUID.randomUUID();
        Optional<UUID> earlier = transaction.execute(status -> earlier(orderId, request, goods, delivery));
        if (earlier.isPresent()) {
            send(earlier.get());
            return;
        }
        Plan plan = transaction.execute(status -> {
            status.setRollbackOnly();
            Left left = requireRefundable(orderId, goods, delivery);
            return new Plan(
                    left,
                    goods.signum() == 0
                            ? new OfferRefund(Money.zero(), Money.zero(), Money.zero())
                            : settlement.refund(orderId, id, goods));
        });
        UUID created = transaction.execute(status -> {
            Left left = requireRefundable(orderId, goods, delivery);
            Optional<UUID> meanwhile = earlier(orderId, request, goods, delivery);
            if (meanwhile.isPresent()) {
                return meanwhile.get();
            }
            if (!left.equals(plan.left())) {
                throw ApiException.conflict("Another refund was made meanwhile, check the order again");
            }
            return create(
                    id, actorId, orderId, request, goods, delivery, plan.split(), itemsOf(orderId, request, goods));
        });
        send(created);
    }

    UUID returnUnused(Payment payment) {
        PaymentRefund refund = new PaymentRefund();
        refund.setOrderId(payment.getOrderId());
        refund.setPurchaseId(payment.getPurchaseId());
        refund.setPaymentId(payment.getId());
        refund.setRequestId(payment.getId());
        refund.setKind(RefundKind.UNUSED_PAYMENT);
        refund.setMoney(payment.getAmount());
        refund.setReason("Nothing was waiting for this payment");
        refund.setNextCheckAt(Instant.now(clock).plus(IN_FLIGHT));
        return refunds.save(refund).getId();
    }

    void send(UUID id) {
        Claim claim = transaction.execute(status -> claim(id));
        if (claim == null) {
            return;
        }
        PaymentRefund refund = claim.refund();
        Sent sent = refund.getMoney().signum() == 0
                ? Sent.done()
                : provider.refund(claim.reference(), Money.of(refund.getMoney()), refund.getReason());
        finish(refund, sent);
    }

    public void reconcile() {
        for (UUID id : refunds.findDue(Instant.now(clock), PageRequest.of(0, BATCH))) {
            try {
                PaymentRefund refund = refunds.findById(id).orElseThrow();
                if (refund.getStatus() == RefundStatus.PENDING) {
                    send(id);
                } else if (refund.getStatus() == RefundStatus.SENDING) {
                    resolve(refund);
                }
            } catch (PaymentProviderException e) {
                log.warn("Refund {} could not be checked: {}", id, e.getMessage());
            } catch (RuntimeException e) {
                log.error("Refund {} could not be reconciled", id, e);
            }
        }
    }

    private Optional<UUID> earlier(UUID orderId, RefundRequest request, BigDecimal goods, BigDecimal delivery) {
        funds.lock(orderId);
        return refunds.findByOrderIdAndRequestId(orderId, request.requestId()).map(refund -> {
            boolean same = refund.getKind() == RefundKind.STAFF
                    && refund.getGoods().compareTo(goods) == 0
                    && refund.getDelivery().compareTo(delivery) == 0
                    && (request.items().isEmpty() || refund.getItems().equals(chosen(request.items())));
            if (!same) {
                throw ApiException.conflict("This request was already used for another refund");
            }
            return refund.getId();
        });
    }

    private Left requireRefundable(UUID orderId, BigDecimal goods, BigDecimal delivery) {
        Funds order = funds.lock(orderId);
        if (!refundable(order.status())) {
            throw ApiException.conflict("Only a paid order can be refunded");
        }
        List<PaymentRefund> found = refunds.findByOrderIdOrderByCreatedAtDesc(orderId);
        if (found.stream().anyMatch(RefundService::blocks)) {
            throw ApiException.conflict("Another refund of this order is not finished yet");
        }
        if (goods.add(delivery).signum() == 0) {
            throw ApiException.invalid("goods", "Enter an amount");
        }
        Left left = left(order, found);
        requireAtMost("goods", goods, left.goods());
        requireAtMost("delivery", delivery, left.delivery());
        return left;
    }

    private static void requireAtMost(String field, BigDecimal wanted, BigDecimal left) {
        if (wanted.compareTo(left) > 0) {
            throw ApiException.invalid(field, "Up to " + left.toPlainString() + " can be refunded");
        }
    }

    private UUID create(
            UUID id,
            UUID actorId,
            UUID orderId,
            RefundRequest request,
            BigDecimal goods,
            BigDecimal delivery,
            OfferRefund split,
            Map<UUID, BigDecimal> items) {
        BigDecimal money = split.money().add(delivery);
        Payment payment = paymentOf(orderId).orElse(null);
        if (money.signum() > 0) {
            if (payment == null) {
                throw ApiException.conflict("The order has no payment to refund");
            }
            if (!until(payment).isAfter(Instant.now(clock))) {
                throw ApiException.conflict("Payriff returns money only for " + window.toDays() + " days");
            }
        }
        String reason = PlainText.clean(request.reason());
        if (reason.isEmpty()) {
            throw ApiException.invalid("reason", "must not be blank");
        }
        PaymentRefund refund = new PaymentRefund();
        refund.setId(id);
        refund.setOrderId(orderId);
        refund.setPaymentId(payment == null ? null : payment.getId());
        refund.setRequestId(request.requestId());
        refund.setKind(RefundKind.STAFF);
        refund.setGoods(goods);
        refund.setDelivery(delivery);
        refund.setMoney(money);
        refund.setBonuses(split.bonuses());
        refund.setCertificate(split.certificate());
        refund.setItems(items);
        refund.setReason(reason);
        refund.setActorId(actorId);
        refund.setNextCheckAt(Instant.now(clock).plus(IN_FLIGHT));
        refunds.saveAndFlush(refund);
        audit.record(
                "ORDER_REFUND",
                "Order",
                orderId,
                null,
                Map.of(
                        "refund", id,
                        "goods", goods.toPlainString(),
                        "delivery", delivery.toPlainString(),
                        "money", money.toPlainString(),
                        "reason", reason));
        return id;
    }

    private Claim claim(UUID id) {
        PaymentRefund refund = locked(id);
        if (refund.getStatus() != RefundStatus.PENDING) {
            return null;
        }
        refund.setStatus(RefundStatus.SENDING);
        refund.setNextCheckAt(Instant.now(clock).plus(IN_FLIGHT));
        return new Claim(refund, referenceOf(refund));
    }

    private void finish(PaymentRefund seen, Sent sent) {
        transaction.executeWithoutResult(status -> {
            PaymentRefund refund = locked(seen.getId());
            if (refund.getStatus() != RefundStatus.SENDING) {
                return;
            }
            refund.setProblem(shortened(sent.problem()));
            switch (sent.outcome()) {
                case DONE -> done(refund);
                case REFUSED -> {
                    failed(refund);
                    log.error("Refund {} was refused: {}", refund.getId(), sent.problem());
                }
                case NOT_SENT -> {
                    if (refund.getKind() == RefundKind.UNUSED_PAYMENT) {
                        refund.setStatus(RefundStatus.PENDING);
                    } else {
                        failed(refund);
                    }
                    refund.setNextCheckAt(Instant.now(clock).plus(RETRY));
                }
                case UNCONFIRMED -> {
                }
            }
        });
    }

    private void done(PaymentRefund refund) {
        refund.setStatus(RefundStatus.DONE);
        if (refund.getKind() != RefundKind.STAFF) {
            return;
        }
        if (refund.getPurchaseId() != null) {
            certificates.refunded(refund.getPurchaseId(), refund.getId());
            return;
        }
        Funds order = funds.find(refund.getOrderId());
        Left left = left(order, refunds.findByOrderIdOrderByCreatedAtDesc(order.id()));
        boolean everything = order.goods().signum() > 0
                ? left.goods().signum() == 0
                : left.delivery().signum() == 0;
        if (everything) {
            funds.refunded(order.id(), refund.getActorId(), refund.getReason());
        }
        if (refund.getGoods().signum() > 0) {
            settlement.refund(order.id(), refund.getId(), refund.getGoods());
        }
        earnings.returned(refund.getId(), refund.getItems());
    }

    private void failed(PaymentRefund refund) {
        refund.setStatus(RefundStatus.FAILED);
        if (refund.getPurchaseId() != null && refund.getKind() == RefundKind.STAFF) {
            certificates.refundFailed(refund.getPurchaseId());
        }
    }

    private Map<UUID, BigDecimal> itemsOf(UUID orderId, RefundRequest request, BigDecimal goods) {
        Funds order = funds.find(orderId);
        if (!order.hasSellers()) {
            return Map.of();
        }
        Map<UUID, BigDecimal> left = leftByLine(order, refunds.findByOrderIdOrderByCreatedAtDesc(orderId));
        if (!request.items().isEmpty()) {
            return checked(request.items(), left, goods);
        }
        BigDecimal everything = left.values().stream().reduce(Money.zero(), BigDecimal::add);
        if (left.size() > 1 && goods.signum() > 0 && goods.compareTo(everything) < 0) {
            throw ApiException.invalid("items", "Choose the returned items");
        }
        Map<UUID, BigDecimal> items = new LinkedHashMap<>();
        BigDecimal open = goods;
        for (Map.Entry<UUID, BigDecimal> line : left.entrySet()) {
            BigDecimal part = line.getValue().min(open);
            if (part.signum() > 0) {
                items.put(line.getKey(), part);
                open = open.subtract(part);
            }
        }
        return items;
    }

    private static Map<UUID, BigDecimal> checked(
            List<RefundItem> requested, Map<UUID, BigDecimal> left, BigDecimal goods) {
        for (int index = 0; index < requested.size(); index++) {
            RefundItem item = requested.get(index);
            BigDecimal most = left.get(item.lineId());
            if (most == null) {
                throw ApiException.invalid("items[" + index + "].lineId", "Item not found");
            }
            requireAtMost("items[" + index + "].amount", item.amount(), most);
        }
        Map<UUID, BigDecimal> items = chosen(requested);
        if (items.size() != requested.size()) {
            throw ApiException.invalid("items", "The same item is listed twice");
        }
        if (items.values().stream().reduce(Money.zero(), BigDecimal::add).compareTo(goods) != 0) {
            throw ApiException.invalid("items", "The items must add up to the amount");
        }
        return items;
    }

    private static Map<UUID, BigDecimal> chosen(List<RefundItem> requested) {
        Map<UUID, BigDecimal> items = new LinkedHashMap<>();
        requested.forEach(item -> items.put(item.lineId(), Money.of(item.amount())));
        return items;
    }

    private static List<RefundableItem> refundableItems(Funds order, List<PaymentRefund> found) {
        if (!order.hasSellers()) {
            return List.of();
        }
        Map<UUID, BigDecimal> left = leftByLine(order, found);
        return order.lines().stream()
                .filter(line -> left.containsKey(line.id()))
                .map(line -> new RefundableItem(line.id(), line.name(), line.variantName(), left.get(line.id())))
                .toList();
    }

    private static Map<UUID, BigDecimal> leftByLine(Funds order, List<PaymentRefund> found) {
        Map<UUID, BigDecimal> left = new LinkedHashMap<>();
        for (FundsLine line : order.lines()) {
            BigDecimal rest = Money.of(line.value()
                    .subtract(returned(
                            found, refund -> refund.getItems().getOrDefault(line.id(), Money.zero()))));
            if (rest.signum() > 0) {
                left.put(line.id(), rest);
            }
        }
        return left;
    }

    private void resolve(PaymentRefund refund) {
        if (refund.getMoney().signum() == 0) {
            finish(refund, Sent.done());
            return;
        }
        transaction.executeWithoutResult(
                status -> locked(refund.getId()).setNextCheckAt(Instant.now(clock).plus(RETRY)));
        String reference = payments.findById(refund.getPaymentId()).orElseThrow().getReference();
        BigDecimal before = refunds.findByPaymentIdAndStatus(refund.getPaymentId(), RefundStatus.DONE).stream()
                .map(PaymentRefund::getMoney)
                .reduce(Money.zero(), BigDecimal::add);
        Outcome outcome = verdict(provider.read(reference), before, refund.getMoney());
        if (outcome == Outcome.UNCONFIRMED) {
            log.error("Refund {} is still not confirmed, check it in the Payriff cabinet", refund.getId());
            return;
        }
        finish(refund, outcome == Outcome.DONE ? Sent.done() : Sent.notSent("Payriff did not receive the refund"));
    }

    private static Outcome verdict(Seen seen, BigDecimal before, BigDecimal money) {
        if (seen.state() == State.REFUNDED) {
            return Outcome.DONE;
        }
        if (seen.state() != State.PAID && seen.state() != State.PARTIALLY_REFUNDED) {
            return Outcome.UNCONFIRMED;
        }
        if (seen.refunded() != null) {
            if (seen.refunded().compareTo(before.add(money)) == 0) {
                return Outcome.DONE;
            }
            return seen.refunded().compareTo(before) == 0 ? Outcome.NOT_SENT : Outcome.UNCONFIRMED;
        }
        if (before.signum() > 0) {
            return Outcome.UNCONFIRMED;
        }
        return seen.state() == State.PAID ? Outcome.NOT_SENT : Outcome.DONE;
    }

    private PaymentRefund locked(UUID id) {
        refunds.findOrderId(id)
                .ifPresentOrElse(
                        funds::lock,
                        () -> certificates.lock(refunds.findPurchaseId(id)
                                .orElseThrow(() -> ApiException.notFound("Refund not found"))));
        return refunds.findById(id).orElseThrow();
    }

    private String referenceOf(PaymentRefund refund) {
        return refund.getPaymentId() == null
                ? null
                : payments.findById(refund.getPaymentId()).orElseThrow().getReference();
    }

    private Optional<Payment> paymentOf(UUID orderId) {
        return payments.findFirstByOrderIdAndStatus(orderId, PaymentStatus.PAID);
    }

    private Instant until(Payment payment) {
        return payment.getPaidAt().plus(window);
    }

    private static boolean refundable(OrderStatus status) {
        return status.bought() || status == OrderStatus.REFUNDED;
    }

    private static boolean blocks(PaymentRefund refund) {
        return refund.getKind() == RefundKind.STAFF && refund.getStatus().open();
    }

    private static Left left(Funds order, List<PaymentRefund> found) {
        return new Left(
                Money.of(order.goods().subtract(returned(found, PaymentRefund::getGoods))),
                Money.of(order.deliveryFee().subtract(returned(found, PaymentRefund::getDelivery))));
    }

    private static BigDecimal returned(List<PaymentRefund> found, Function<PaymentRefund, BigDecimal> part) {
        return found.stream()
                .filter(refund -> refund.getStatus() == RefundStatus.DONE)
                .map(part)
                .reduce(Money.zero(), BigDecimal::add);
    }

    private static String shortened(String problem) {
        if (problem == null) {
            return null;
        }
        String line = PlainText.clean(problem).replaceAll("\\s+", " ");
        return line.length() > MAX_PROBLEM ? line.substring(0, MAX_PROBLEM) : line;
    }
}
