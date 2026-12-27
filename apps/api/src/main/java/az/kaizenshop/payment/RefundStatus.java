package az.kaizenshop.payment;

public enum RefundStatus {
    PENDING,
    SENDING,
    DONE,
    FAILED;

    boolean open() {
        return this == PENDING || this == SENDING;
    }
}
