package az.kaizenshop.analytics;

import az.kaizenshop.analytics.AnalyticsDtos.CampaignRow;
import az.kaizenshop.analytics.AnalyticsDtos.CategoryRow;
import az.kaizenshop.analytics.AnalyticsDtos.CertificateSales;
import az.kaizenshop.analytics.AnalyticsDtos.CustomerSales;
import az.kaizenshop.analytics.AnalyticsDtos.DemandRow;
import az.kaizenshop.analytics.AnalyticsDtos.PlaceKind;
import az.kaizenshop.analytics.AnalyticsDtos.PlaceRow;
import az.kaizenshop.analytics.AnalyticsDtos.ProductRow;
import az.kaizenshop.analytics.AnalyticsDtos.PromoRow;
import az.kaizenshop.analytics.AnalyticsDtos.SalesPoint;
import az.kaizenshop.analytics.AnalyticsDtos.SalesReport;
import az.kaizenshop.catalog.CatalogDtos.ProductPlace;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.Money;
import az.kaizenshop.order.OrderReports;
import az.kaizenshop.order.OrderReports.CampaignSale;
import az.kaizenshop.order.OrderReports.ProductSale;
import az.kaizenshop.order.OrderReports.Sale;
import az.kaizenshop.payment.RefundReports;
import az.kaizenshop.promotion.CampaignService;
import az.kaizenshop.promotion.CertificatePurchaseService;
import az.kaizenshop.promotion.CertificateSaleDtos.CertificatesSold;
import az.kaizenshop.wishlist.FavouriteService;
import az.kaizenshop.wishlist.StockAlertService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AnalyticsService {

    private final OrderReports orders;
    private final RefundReports refunds;
    private final CertificatePurchaseService purchases;
    private final CatalogService catalog;
    private final CampaignService campaigns;
    private final FavouriteService favourites;
    private final StockAlertService alerts;

    public AnalyticsService(
            OrderReports orders,
            RefundReports refunds,
            CertificatePurchaseService purchases,
            CatalogService catalog,
            CampaignService campaigns,
            FavouriteService favourites,
            StockAlertService alerts) {
        this.orders = orders;
        this.refunds = refunds;
        this.purchases = purchases;
        this.catalog = catalog;
        this.campaigns = campaigns;
        this.favourites = favourites;
        this.alerts = alerts;
    }

    public SalesReport sales(Period period) {
        List<Sale> sales = orders.sales(period.start(), period.end());
        BigDecimal goods = sum(sales, Sale::goods);
        Set<UUID> known = orders.buyersBefore(period.start(), buyers(sales));
        Map<Boolean, List<Sale>> returning =
                sales.stream().collect(Collectors.partitioningBy(sale -> known.contains(sale.userId())));
        Map<LocalDate, List<Sale>> dated =
                sales.stream().collect(Collectors.groupingBy(sale -> period.bucket(sale.paidAt())));
        return new SalesReport(
                period.from(),
                period.to(),
                period.step(),
                sales.size(),
                goods,
                average(goods, sales.size()),
                sum(sales, Sale::deliveryFee),
                sum(sales, Sale::total),
                refunds.refundedGoods(period.start(), period.end()),
                certificates(period),
                customers(returning.get(false)),
                customers(returning.get(true)),
                period.buckets().stream()
                        .map(day -> point(day, dated.getOrDefault(day, List.of())))
                        .toList());
    }

    private CertificateSales certificates(Period period) {
        CertificatesSold sold = purchases.sold(period.start(), period.end());
        return new CertificateSales(
                sold.count(), sold.amount(), refunds.refundedCertificates(period.start(), period.end()));
    }

    public List<ProductRow> products(Period period) {
        List<ProductSale> sold = orders.products(period.start(), period.end());
        Map<UUID, ProductPlace> places = places(sold);
        return sold.stream()
                .map(sale -> {
                    ProductPlace place = places.get(sale.productId());
                    return new ProductRow(
                            sale.productId(),
                            place == null ? sale.name() : place.name(),
                            place == null ? null : place.categoryName(),
                            sale.orders(),
                            sale.quantity(),
                            Money.of(sale.sales()));
                })
                .sorted(bySales(ProductRow::sales, ProductRow::name))
                .toList();
    }

    public List<CategoryRow> categories(Period period) {
        List<ProductSale> sold = orders.products(period.start(), period.end());
        Map<UUID, ProductPlace> places = places(sold);
        return sold.stream()
                .filter(sale -> places.containsKey(sale.productId()))
                .collect(Collectors.groupingBy(sale -> places.get(sale.productId()).categoryId()))
                .values()
                .stream()
                .map(group -> {
                    ProductPlace place = places.get(group.getFirst().productId());
                    return new CategoryRow(
                            place.categoryId(),
                            place.categoryName(),
                            group.size(),
                            group.stream().mapToLong(ProductSale::quantity).sum(),
                            sum(group, ProductSale::sales));
                })
                .sorted(bySales(CategoryRow::sales, CategoryRow::name))
                .toList();
    }

    public List<PlaceRow> places(Period period) {
        return orders.sales(period.start(), period.end()).stream()
                .collect(Collectors.groupingBy(AnalyticsService::placeId))
                .values()
                .stream()
                .map(AnalyticsService::place)
                .sorted(bySales(PlaceRow::sales, PlaceRow::name))
                .toList();
    }

    public List<CampaignRow> campaigns(Period period) {
        List<CampaignSale> sold = orders.campaigns(period.start(), period.end());
        Map<UUID, String> names =
                campaigns.names(sold.stream().map(CampaignSale::campaignId).toList());
        return sold.stream()
                .map(sale -> new CampaignRow(
                        sale.campaignId(),
                        names.get(sale.campaignId()),
                        sale.orders(),
                        sale.quantity(),
                        Money.of(sale.discount()),
                        Money.of(sale.sales())))
                .sorted(bySales(CampaignRow::sales, row -> row.campaignId().toString()))
                .toList();
    }

    public List<PromoRow> promoCodes(Period period) {
        return orders.sales(period.start(), period.end()).stream()
                .filter(sale -> sale.promoCode() != null)
                .collect(Collectors.groupingBy(Sale::promoCode))
                .entrySet()
                .stream()
                .map(code -> new PromoRow(
                        code.getKey(),
                        code.getValue().size(),
                        buyers(code.getValue()).size(),
                        sum(code.getValue(), Sale::promoDiscount),
                        sum(code.getValue(), Sale::goods)))
                .sorted(bySales(PromoRow::sales, PromoRow::code))
                .toList();
    }

    public List<DemandRow> wishlist() {
        Map<UUID, Long> liked = favourites.countByProduct();
        Map<UUID, Long> awaited = alerts.countByProduct();
        Set<UUID> ids = new HashSet<>(liked.keySet());
        ids.addAll(awaited.keySet());
        return catalog.places(ids).values().stream()
                .map(place -> new DemandRow(
                        place.productId(),
                        place.name(),
                        place.categoryName(),
                        liked.getOrDefault(place.productId(), 0L),
                        awaited.getOrDefault(place.productId(), 0L)))
                .sorted(Comparator.comparingLong((DemandRow row) -> row.favourites() + row.stockAlerts())
                        .reversed()
                        .thenComparing(DemandRow::name))
                .toList();
    }

    private Map<UUID, ProductPlace> places(List<ProductSale> sold) {
        return catalog.places(sold.stream().map(ProductSale::productId).collect(Collectors.toSet()));
    }

    private static UUID placeId(Sale sale) {
        return sale.branchId() == null ? sale.zoneId() : sale.branchId();
    }

    private static PlaceRow place(List<Sale> sales) {
        Sale latest = sales.getLast();
        boolean pickup = latest.branchId() != null;
        return new PlaceRow(
                placeId(latest),
                pickup ? PlaceKind.BRANCH : PlaceKind.DELIVERY,
                pickup ? latest.branchName() : latest.zoneName().current(),
                sales.size(),
                sum(sales, Sale::goods));
    }

    private static CustomerSales customers(List<Sale> sales) {
        return new CustomerSales(buyers(sales).size(), sales.size(), sum(sales, Sale::goods));
    }

    private static SalesPoint point(LocalDate day, List<Sale> sales) {
        return new SalesPoint(day, sales.size(), sum(sales, Sale::goods));
    }

    private static Set<UUID> buyers(List<Sale> sales) {
        return sales.stream().map(Sale::userId).collect(Collectors.toSet());
    }

    private static BigDecimal average(BigDecimal amount, int count) {
        return count == 0 ? Money.zero() : amount.divide(BigDecimal.valueOf(count), Money.SCALE, RoundingMode.HALF_UP);
    }

    private static <T> BigDecimal sum(Collection<T> rows, Function<T, BigDecimal> amount) {
        return Money.of(rows.stream().map(amount).reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    private static <T> Comparator<T> bySales(Function<T, BigDecimal> sales, Function<T, String> name) {
        return Comparator.comparing(sales).reversed().thenComparing(name);
    }
}
