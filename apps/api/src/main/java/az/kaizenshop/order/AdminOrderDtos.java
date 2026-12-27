package az.kaizenshop.order;

import az.kaizenshop.common.Money;
import az.kaizenshop.order.OrderDtos.OrderDetail;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class AdminOrderDtos {

    private AdminOrderDtos() {
    }

    public record AdminOrderRow(
            UUID id,
            long number,
            OrderStatus status,
            Fulfilment fulfilment,
            String contactName,
            String contactPhone,
            String place,
            int itemCount,
            BigDecimal total,
            Instant createdAt) {

        static AdminOrderRow from(Order order) {
            return new AdminOrderRow(
                    order.getId(),
                    order.getNumber(),
                    order.getStatus(),
                    order.getFulfilment(),
                    order.getContactName(),
                    order.getContactPhone(),
                    order.getFulfilment() == Fulfilment.PICKUP ? order.getBranchName() : order.getZoneName().current(),
                    order.getItemCount(),
                    Money.of(order.getTotal()),
                    order.getCreatedAt());
        }
    }

    public record AdminOrderStep(OrderStatus status, UUID actorId, String actorName, String note, Instant at) {
    }

    public record AdminOrderDetail(OrderDetail order, UUID userId, List<OrderStatus> next, List<AdminOrderStep> steps) {
    }

    public record StatusChange(@NotNull OrderStatus status, @Size(max = 500) String note) {
    }
}
