package az.kaizenshop.order;

import az.kaizenshop.common.LocalizedText;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class OrderReports {

    private final OrderRepository orders;

    public OrderReports(OrderRepository orders) {
        this.orders = orders;
    }

    public record Sale(
            UUID orderId,
            UUID userId,
            Instant paidAt,
            UUID branchId,
            String branchName,
            UUID zoneId,
            LocalizedText zoneName,
            String promoCode,
            BigDecimal promoDiscount,
            BigDecimal goods,
            BigDecimal deliveryFee,
            BigDecimal total) {

        static Sale from(Order order) {
            return new Sale(
                    order.getId(),
                    order.getUserId(),
                    order.getPaidAt(),
                    order.getBranchId(),
                    order.getBranchName(),
                    order.getZoneId(),
                    order.getZoneName(),
                    order.getPromoCode(),
                    order.getPromoDiscount(),
                    order.goodsTotal(),
                    order.getDeliveryFee(),
                    order.getTotal());
        }
    }

    public record ProductSale(UUID productId, String name, long orders, long quantity, BigDecimal sales) {
    }

    public record CampaignSale(UUID campaignId, long orders, long quantity, BigDecimal sales, BigDecimal discount) {
    }

    public List<Sale> sales(Instant from, Instant to) {
        return orders.findPaid(from, to).stream().map(Sale::from).toList();
    }

    public List<ProductSale> products(Instant from, Instant to) {
        return orders.sumByProduct(from, to);
    }

    public List<CampaignSale> campaigns(Instant from, Instant to) {
        return orders.sumByCampaign(from, to);
    }

    public Set<UUID> buyersBefore(Instant from, Collection<UUID> userIds) {
        return userIds.isEmpty() ? Set.of() : orders.findBuyersBefore(from, userIds);
    }
}
