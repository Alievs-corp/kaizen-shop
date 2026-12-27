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
    EXPIRED,
    REFUNDED;

    static final Set<OrderStatus> BOUGHT = EnumSet.of(PAID, PREPARING, SHIPPED, READY, COMPLETED);

    static final Set<OrderStatus> SOLD = EnumSet.of(PAID, PREPARING, SHIPPED, READY, COMPLETED, REFUNDED);

    static final Set<OrderStatus> IN_THE_SHOP = EnumSet.of(PAID, PREPARING, READY);

    public boolean bought() {
        return BOUGHT.contains(this);
    }

    boolean canBecome(OrderStatus next, Fulfilment fulfilment) {
        return switch (this) {
            case PENDING_PAYMENT -> next == PAID || next == CANCELLED || next == EXPIRED;
            case PAID -> next == PREPARING || next == REFUNDED;
            case PREPARING -> next == (fulfilment == Fulfilment.DELIVERY ? SHIPPED : READY) || next == REFUNDED;
            case SHIPPED, READY -> next == COMPLETED || next == REFUNDED;
            case COMPLETED -> next == REFUNDED;
            case CANCELLED, EXPIRED, REFUNDED -> false;
        };
    }
}
