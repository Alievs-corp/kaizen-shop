package az.kaizenshop.analytics;

public record DashboardResponse(
        long productCount,
        long activeProductCount,
        long outOfStockCount,
        long lowStockCount,
        long categoryCount,
        long franchiseCount,
        long customerCount) {
}
