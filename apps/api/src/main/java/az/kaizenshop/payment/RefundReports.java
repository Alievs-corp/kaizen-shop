package az.kaizenshop.payment;

import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RefundReports {

    private final PaymentRefundRepository refunds;

    public RefundReports(PaymentRefundRepository refunds) {
        this.refunds = refunds;
    }

    @Transactional(readOnly = true)
    public BigDecimal refundedGoods(Instant from, Instant to) {
        return Money.of(refunds.sumGoods(from, to));
    }

    @Transactional(readOnly = true)
    public BigDecimal refundedCertificates(Instant from, Instant to) {
        return Money.of(refunds.sumCertificates(from, to));
    }
}
