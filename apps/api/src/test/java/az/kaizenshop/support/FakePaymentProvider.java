package az.kaizenshop.support;

import az.kaizenshop.common.Money;
import az.kaizenshop.payment.PaymentProvider;
import az.kaizenshop.payment.PaymentProviderException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Supplier;

public class FakePaymentProvider implements PaymentProvider {

    private final Map<String, Seen> payments = new ConcurrentHashMap<>();
    private final List<NewPayment> opened = new CopyOnWriteArrayList<>();
    private final List<BigDecimal> refunds = new CopyOnWriteArrayList<>();
    private volatile PaymentProvider real;
    private volatile boolean available;
    private volatile boolean reachable;
    private volatile Supplier<Sent> refundAnswer;

    public FakePaymentProvider() {
        clear();
    }

    @Override
    public boolean available() {
        return available;
    }

    @Override
    public Page open(NewPayment payment) {
        opened.add(payment);
        requireReachable();
        if (real != null) {
            return real.open(payment);
        }
        String reference = UUID.randomUUID().toString();
        payments.put(reference, new Seen(State.WAITING, payment.amount(), Money.CURRENCY, null));
        return new Page(reference, "https://pay.test/" + reference);
    }

    @Override
    public Seen read(String reference) {
        requireReachable();
        return real == null ? payments.get(reference) : real.read(reference);
    }

    @Override
    public Sent refund(String reference, BigDecimal amount, String reason) {
        refunds.add(amount);
        if (real != null) {
            return real.refund(reference, amount, reason);
        }
        return refundAnswer.get();
    }

    public void delegateTo(PaymentProvider provider) {
        real = provider;
    }

    public void unavailable() {
        available = false;
    }

    public void reachable(boolean next) {
        reachable = next;
    }

    public void answerRefunds(Supplier<Sent> next) {
        refundAnswer = next;
    }

    public void becomes(String reference, State state) {
        becomes(reference, state, null);
    }

    public void becomes(String reference, State state, BigDecimal refunded) {
        payments.computeIfPresent(
                reference, (key, seen) -> new Seen(state, seen.amount(), seen.currency(), refunded));
    }

    public void answers(String reference, Seen seen) {
        payments.put(reference, seen);
    }

    public List<NewPayment> opened() {
        return opened;
    }

    public List<BigDecimal> refunds() {
        return refunds;
    }

    public void clear() {
        payments.clear();
        opened.clear();
        refunds.clear();
        real = null;
        available = true;
        reachable = true;
        refundAnswer = Sent::done;
    }

    private void requireReachable() {
        if (!reachable) {
            throw new PaymentProviderException("Unreachable");
        }
    }
}
