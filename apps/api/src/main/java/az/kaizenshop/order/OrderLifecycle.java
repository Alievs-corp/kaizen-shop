package az.kaizenshop.order;

import az.kaizenshop.cart.OfferSettlement;
import az.kaizenshop.catalog.VariantStock;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.loyalty.LoyaltyService;
import az.kaizenshop.seller.SellerEarnings;
import az.kaizenshop.seller.SellerEarnings.SoldLine;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(propagation = Propagation.MANDATORY)
public class OrderLifecycle {

    private final OrderRepository orders;
    private final OrderEventRepository history;
    private final OfferSettlement settlement;
    private final LoyaltyService loyalty;
    private final SellerEarnings earnings;
    private final VariantStock stock;
    private final EntityManager entityManager;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public OrderLifecycle(
            OrderRepository orders,
            OrderEventRepository history,
            OfferSettlement settlement,
            LoyaltyService loyalty,
            SellerEarnings earnings,
            VariantStock stock,
            EntityManager entityManager,
            ApplicationEventPublisher events,
            Clock clock) {
        this.orders = orders;
        this.history = history;
        this.settlement = settlement;
        this.loyalty = loyalty;
        this.earnings = earnings;
        this.stock = stock;
        this.entityManager = entityManager;
        this.events = events;
        this.clock = clock;
    }

    Order lock(UUID id) {
        Order order = orders.lockById(id).orElseThrow(() -> ApiException.notFound("Order not found"));
        entityManager.refresh(order);
        return order;
    }

    void opened(Order order, UUID actorId) {
        record(order, actorId, null);
    }

    void change(Order order, OrderStatus next, UUID actorId, String note) {
        if (!order.getStatus().canBecome(next, order.getFulfilment())) {
            throw ApiException.conflict(
                    "An order that is " + order.getStatus() + " cannot become " + next);
        }
        OrderStatus before = order.getStatus();
        order.setStatus(next);
        switch (next) {
            case PAID -> {
                order.setPaidAt(Instant.now(clock));
                loyalty.purchaseCompleted(order.getUserId(), order.getId(), order.earningTotal());
                earnings.sold(order.getId(), order.getNumber(), order.getPaidAt(), soldLines(order));
            }
            case COMPLETED -> earnings.completed(order.getId(), order.getPaidAt());
            case CANCELLED, EXPIRED -> {
                putBack(order);
                settlement.release(order.getId());
            }
            case REFUNDED -> {
                if (OrderStatus.IN_THE_SHOP.contains(before)) {
                    putBack(order);
                }
            }
            default -> {
            }
        }
        record(order, actorId, note);
    }

    private static List<SoldLine> soldLines(Order order) {
        return order.getLines().stream()
                .filter(line -> line.getSellerId() != null)
                .map(line -> new SoldLine(
                        line.getId(),
                        line.getSellerId(),
                        line.getProductId(),
                        line.getProductName().resolve(LocalizedText.DEFAULT_LANGUAGE),
                        line.getQuantity(),
                        line.getCommissionPercent(),
                        line.value()))
                .toList();
    }

    private void putBack(Order order) {
        stock.putBack(order.getLines().stream()
                .collect(Collectors.toMap(OrderLine::getVariantId, OrderLine::getQuantity)));
    }

    private void record(Order order, UUID actorId, String note) {
        OrderEvent event = new OrderEvent();
        event.setOrderId(order.getId());
        event.setStatus(order.getStatus());
        event.setActorId(actorId);
        event.setNote(note);
        event.setStep(history.countByOrderId(order.getId()));
        history.save(event);
        events.publishEvent(new OrderStatusChanged(
                order.getId(), order.getNumber(), order.getUserId(), order.getStatus()));
    }
}
