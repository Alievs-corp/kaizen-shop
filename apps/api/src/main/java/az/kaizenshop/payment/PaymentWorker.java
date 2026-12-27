package az.kaizenshop.payment;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.payments.worker", havingValue = "true", matchIfMissing = true)
public class PaymentWorker {

    private final PaymentService payments;
    private final RefundService refunds;
    private final PaymentProvider provider;

    public PaymentWorker(PaymentService payments, RefundService refunds, PaymentProvider provider) {
        this.payments = payments;
        this.refunds = refunds;
        this.provider = provider;
    }

    @Scheduled(fixedDelayString = "PT30S", initialDelayString = "PT20S")
    public void reconcile() {
        if (provider.available()) {
            payments.reconcile();
            refunds.reconcile();
        }
    }
}
