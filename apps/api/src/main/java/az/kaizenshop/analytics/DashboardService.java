package az.kaizenshop.analytics;

import az.kaizenshop.catalog.CatalogDtos.CatalogStats;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.user.UserService;
import org.springframework.stereotype.Service;

@Service
public class DashboardService {

    private final CatalogService catalog;
    private final UserService users;

    public DashboardService(CatalogService catalog, UserService users) {
        this.catalog = catalog;
        this.users = users;
    }

    public DashboardResponse summary() {
        CatalogStats stats = catalog.stats();
        return new DashboardResponse(
                stats.productCount(),
                stats.activeProductCount(),
                stats.outOfStockCount(),
                stats.lowStockCount(),
                stats.categoryCount(),
                stats.franchiseCount(),
                users.countCustomers());
    }
}
