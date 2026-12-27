package az.kaizenshop.analytics;

import az.kaizenshop.analytics.AnalyticsDtos.CampaignRow;
import az.kaizenshop.analytics.AnalyticsDtos.CategoryRow;
import az.kaizenshop.analytics.AnalyticsDtos.DemandRow;
import az.kaizenshop.analytics.AnalyticsDtos.PlaceRow;
import az.kaizenshop.analytics.AnalyticsDtos.ProductRow;
import az.kaizenshop.analytics.AnalyticsDtos.PromoRow;
import az.kaizenshop.analytics.AnalyticsDtos.SalesReport;
import az.kaizenshop.common.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/analytics")
@PreAuthorize("hasAuthority('ANALYTICS')")
@SecurityRequirement(name = "bearerAuth")
public class AnalyticsController {

    private final AnalyticsService analytics;
    private final Clock clock;

    public AnalyticsController(AnalyticsService analytics, Clock clock) {
        this.analytics = analytics;
        this.clock = clock;
    }

    @GetMapping("/sales")
    public ApiResponse<SalesReport> sales(
            @RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(analytics.sales(Period.of(from, to, clock)));
    }

    @GetMapping("/products")
    public ApiResponse<List<ProductRow>> products(
            @RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(analytics.products(Period.of(from, to, clock)));
    }

    @GetMapping("/categories")
    public ApiResponse<List<CategoryRow>> categories(
            @RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(analytics.categories(Period.of(from, to, clock)));
    }

    @GetMapping("/places")
    public ApiResponse<List<PlaceRow>> places(
            @RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(analytics.places(Period.of(from, to, clock)));
    }

    @GetMapping("/campaigns")
    public ApiResponse<List<CampaignRow>> campaigns(
            @RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(analytics.campaigns(Period.of(from, to, clock)));
    }

    @GetMapping("/promo-codes")
    public ApiResponse<List<PromoRow>> promoCodes(
            @RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(analytics.promoCodes(Period.of(from, to, clock)));
    }

    @GetMapping("/wishlist")
    public ApiResponse<List<DemandRow>> wishlist() {
        return ApiResponse.ok(analytics.wishlist());
    }
}
