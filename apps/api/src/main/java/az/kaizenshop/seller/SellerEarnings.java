package az.kaizenshop.seller;

import az.kaizenshop.common.Money;
import az.kaizenshop.config.AppProperties;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(propagation = Propagation.MANDATORY)
public class SellerEarnings {

    private final SellerRepository sellers;
    private final SellerSaleRepository sales;
    private final SellerEntryRepository entries;
    private final EntityManager entityManager;
    private final Duration refundWindow;
    private final Clock clock;

    public SellerEarnings(
            SellerRepository sellers,
            SellerSaleRepository sales,
            SellerEntryRepository entries,
            EntityManager entityManager,
            AppProperties properties,
            Clock clock) {
        this.sellers = sellers;
        this.sales = sales;
        this.entries = entries;
        this.entityManager = entityManager;
        this.refundWindow = properties.payments().refundWindow();
        this.clock = clock;
    }

    public record SoldLine(
            UUID lineId,
            UUID sellerId,
            UUID productId,
            String productName,
            int quantity,
            BigDecimal percent,
            BigDecimal goods) {
    }

    public void sold(UUID orderId, long orderNumber, Instant paidAt, List<SoldLine> lines) {
        for (SoldLine line : lines) {
            if (line.goods().signum() <= 0) {
                continue;
            }
            SellerSale sale = new SellerSale();
            sale.setSellerId(line.sellerId());
            sale.setOrderId(orderId);
            sale.setOrderLineId(line.lineId());
            sale.setOrderNumber(orderNumber);
            sale.setProductId(line.productId());
            sale.setProductName(line.productName());
            sale.setQuantity(line.quantity());
            sale.setPercent(line.percent() == null ? Money.zero() : Money.of(line.percent()));
            sale.setGoods(Money.of(line.goods()));
            sale.setCommission(Money.percent(line.goods(), sale.getPercent()));
            sale.setSoldAt(paidAt);
            sales.saveAndFlush(sale);
            post(sale, SellerEntryKind.SALE, sale.getGoods(), sale.getCommission(), orderId, "sale:" + line.lineId());
        }
    }

    public void completed(UUID orderId, Instant paidAt) {
        Instant now = Instant.now(clock);
        Instant closed = paidAt.plus(refundWindow);
        sales.findByOrderId(orderId).forEach(sale -> sale.setAvailableAt(closed.isAfter(now) ? closed : now));
    }

    public void returned(UUID refundId, Map<UUID, BigDecimal> values) {
        if (values.isEmpty()) {
            return;
        }
        List<SellerSale> affected = sales.findByOrderLineIdIn(values.keySet());
        affected.stream().map(SellerSale::getSellerId).distinct().sorted().forEach(sellers::lockById);
        affected.stream().sorted(Comparator.comparing(SellerSale::getOrderLineId)).forEach(sale -> {
            entityManager.refresh(sale);
            BigDecimal goods = values.get(sale.getOrderLineId());
            BigDecimal commission = sale.takeBack(goods);
            post(
                    sale,
                    SellerEntryKind.REFUND,
                    goods.negate(),
                    commission.negate(),
                    refundId,
                    "refund:" + refundId + ":" + sale.getOrderLineId());
        });
        sales.flush();
    }

    private void post(
            SellerSale sale, SellerEntryKind kind, BigDecimal goods, BigDecimal commission, UUID reference, String key) {
        SellerEntry entry = new SellerEntry();
        entry.setSellerId(sale.getSellerId());
        entry.setKind(kind);
        entry.setGoods(Money.of(goods));
        entry.setCommission(Money.of(commission));
        entry.setAmount(Money.of(goods.subtract(commission)));
        entry.setOrderNumber(sale.getOrderNumber());
        entry.setReference(reference);
        entry.setKey(key);
        entries.saveAndFlush(entry);
    }
}
