package az.kaizenshop.order;

import az.kaizenshop.common.ApiException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(propagation = Propagation.MANDATORY)
public class OrderFunds {

    private final OrderRepository orders;
    private final OrderLifecycle lifecycle;

    public OrderFunds(OrderRepository orders, OrderLifecycle lifecycle) {
        this.orders = orders;
        this.lifecycle = lifecycle;
    }

    public record Funds(
            UUID id,
            long number,
            OrderStatus status,
            BigDecimal total,
            BigDecimal goods,
            BigDecimal deliveryFee,
            Instant reservedUntil,
            List<FundsLine> lines) {

        static Funds from(Order order) {
            return new Funds(
                    order.getId(),
                    order.getNumber(),
                    order.getStatus(),
                    order.getTotal(),
                    order.goodsTotal(),
                    order.getDeliveryFee(),
                    order.getReservedUntil(),
                    order.getLines().stream().map(FundsLine::from).toList());
        }

        public boolean hasSellers() {
            return lines.stream().anyMatch(line -> line.sellerId() != null);
        }
    }

    public record FundsLine(UUID id, UUID sellerId, String name, String variantName, BigDecimal value) {

        static FundsLine from(OrderLine line) {
            return new FundsLine(
                    line.getId(),
                    line.getSellerId(),
                    line.getProductName().current(),
                    line.getVariantName().current(),
                    line.value());
        }
    }

    public Funds find(UUID id) {
        return Funds.from(orders.findById(id).orElseThrow(OrderFunds::missing));
    }

    public Funds lock(UUID id) {
        return Funds.from(lifecycle.lock(id));
    }

    public Funds lockOwn(UUID userId, UUID id) {
        if (orders.findByIdAndUserId(id, userId).isEmpty()) {
            throw missing();
        }
        return lock(id);
    }

    public void refunded(UUID id, UUID actorId, String note) {
        Order order = lifecycle.lock(id);
        if (order.getStatus() != OrderStatus.REFUNDED) {
            lifecycle.change(order, OrderStatus.REFUNDED, actorId, note);
        }
    }

    private static ApiException missing() {
        return ApiException.notFound("Order not found");
    }
}
