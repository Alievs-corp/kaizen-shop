package az.kaizenshop.payment;

public enum PaymentStatus {
    STARTING,
    PENDING,
    PAID,
    FAILED,
    RETURNED,
    REVIEW;

    boolean settled() {
        return this == PAID || this == RETURNED || this == REVIEW;
    }
}
