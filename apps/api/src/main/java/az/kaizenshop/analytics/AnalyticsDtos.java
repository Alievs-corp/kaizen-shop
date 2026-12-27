package az.kaizenshop.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class AnalyticsDtos {

    private AnalyticsDtos() {
    }

    public record SalesReport(
            LocalDate from,
            LocalDate to,
            ReportStep step,
            long orders,
            BigDecimal sales,
            BigDecimal averageOrder,
            BigDecimal deliveryFees,
            BigDecimal paidByCard,
            BigDecimal refundedGoods,
            CertificateSales certificates,
            CustomerSales newCustomers,
            CustomerSales returningCustomers,
            List<SalesPoint> points) {
    }

    public record CertificateSales(long count, BigDecimal amount, BigDecimal refunded) {
    }

    public record CustomerSales(long customers, long orders, BigDecimal sales) {
    }

    public record SalesPoint(LocalDate date, long orders, BigDecimal sales) {
    }

    public record ProductRow(
            UUID productId, String name, String categoryName, long orders, long quantity, BigDecimal sales) {
    }

    public record CategoryRow(UUID categoryId, String name, long products, long quantity, BigDecimal sales) {
    }

    public record PlaceRow(UUID id, PlaceKind kind, String name, long orders, BigDecimal sales) {
    }

    public enum PlaceKind {
        BRANCH,
        DELIVERY
    }

    public record CampaignRow(
            UUID campaignId, String name, long orders, long quantity, BigDecimal discount, BigDecimal sales) {
    }

    public record PromoRow(String code, long orders, long customers, BigDecimal discount, BigDecimal sales) {
    }

    public record DemandRow(UUID productId, String name, String categoryName, long favourites, long stockAlerts) {
    }
}
