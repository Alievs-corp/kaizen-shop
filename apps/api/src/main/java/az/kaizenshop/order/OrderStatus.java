package az.kaizenshop.order;

import java.util.EnumSet;
import java.util.Set;

public enum OrderStatus {
    PENDING_PAYMENT,
    PAID,
    PREPARING,
    SHIPPED,
    READY,
    COMPLETED,
    CANCELLED,
    EXPIRED;

    static final Set<OrderStatus> BOUGHT = EnumSet.of(PAID, PREPARING, SHIPPED, READY, COMPLETED);

    public boolean bought() {
        return BOUGHT.contains(this);
    }

    boolean canBecome(OrderStatus next, Fulfilment fulfilment) {
        return switch (this) {
            case PENDING_PAYMENT -> next == PAID || next == CANCELLED || next == EXPIRED;
            case PAID -> next == PREPARING;
            case PREPARING -> next == (fulfilment == Fulfilment.DELIVERY ? SHIPPED : READY);
            case SHIPPED, READY -> next == COMPLETED;
            case COMPLETED, CANCELLED, EXPIRED -> false;
        };
    }
}
