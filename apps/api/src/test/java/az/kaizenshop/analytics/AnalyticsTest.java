package az.kaizenshop.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import az.kaizenshop.order.OrderTest;
import az.kaizenshop.payment.PaymentProvider;
import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class AnalyticsTest extends OrderTest {

    private static final String RANGE = "?from=2026-03-01&to=2026-03-31";

    private User aysel;
    private User kamran;
    private UUID branch;
    private UUID zone;
    private UUID figure;
    private UUID poster;

    @BeforeEach
    void seedOrders() throws Exception {
        aysel = customer(1);
        kamran = customer(2);
        branch = branch();
        zone = zone("5.00", null);
        figure = item("figure", "40.00", 50);
        poster = item("poster", "10.00", 50);

        paidAt("2026-02-10T10:00:00Z", place(aysel, pickup(branch, "10.00", Map.of(poster, 1))));
        paidAt("2026-02-28T20:00:00Z", place(aysel, pickup(branch, "50.00", Map.of(figure, 1, poster, 1))));
        create("/admin/campaigns", campaign());
        create("/admin/promo-codes", promo());
        Map<String, Object> reduced = delivery(zone, "75.00", Map.of(figure, 2));
        reduced.put("promoCode", "SPRING");
        paidAt("2026-03-15T12:00:00Z", place(kamran, reduced));
        paidAt("2026-03-31T19:59:59Z", place(kamran, pickup(branch, "9.00", Map.of(poster, 1))));
        paidAt("2026-03-31T20:00:00Z", place(kamran, pickup(branch, "9.00", Map.of(poster, 1))));
        place(aysel, pickup(branch, "36.00", Map.of(figure, 1)));
    }

    @Test
    void theSalesReportMatchesTheOrders() throws Exception {
        JsonNode report = report("sales", RANGE);

        assertThat(report.get("orders").asInt()).isEqualTo(3);
        assertThat(report.get("sales").asString()).isEqualTo("129.00");
        assertThat(report.get("averageOrder").asString()).isEqualTo("43.00");
        assertThat(report.get("deliveryFees").asString()).isEqualTo("5.00");
        assertThat(report.get("paidByCard").asString()).isEqualTo("134.00");
        assertThat(report.get("step").asString()).isEqualTo("DAY");
        assertThat(report.get("points")).hasSize(31);
        assertThat(report.at("/points/0/sales").asString()).isEqualTo("50.00");
        assertThat(report.at("/points/14/sales").asString()).isEqualTo("70.00");
        assertThat(report.at("/points/30/sales").asString()).isEqualTo("9.00");

        BigDecimal stored = jdbc.queryForObject(
                "select sum(subtotal - campaign_discount - promo_discount) from orders where paid_at >= ? and paid_at < ?",
                BigDecimal.class,
                at("2026-02-28T20:00:00Z"),
                at("2026-03-31T20:00:00Z"));
        assertThat(new BigDecimal(report.get("sales").asString())).isEqualByComparingTo(stored);
        for (String part : List.of("products", "categories", "places")) {
            assertThat(total(report(part, RANGE))).as(part).isEqualByComparingTo(stored);
        }
        assertThat(total(report.get("points"))).isEqualByComparingTo(stored);
    }

    @Test
    void aCustomerIsNewUntilTheFirstPaidOrder() throws Exception {
        JsonNode report = report("sales", RANGE);
        assertThat(report.at("/newCustomers/customers").asInt()).isEqualTo(1);
        assertThat(report.at("/newCustomers/orders").asInt()).isEqualTo(2);
        assertThat(report.at("/newCustomers/sales").asString()).isEqualTo("79.00");
        assertThat(report.at("/returningCustomers/customers").asInt()).isEqualTo(1);
        assertThat(report.at("/returningCustomers/sales").asString()).isEqualTo("50.00");
    }

    @Test
    void salesAreSplitByProductCategoryAndPlace() throws Exception {
        JsonNode products = report("products", RANGE);
        assertThat(products).hasSize(2);
        assertThat(products.at("/0/quantity").asInt()).isEqualTo(3);
        assertThat(products.at("/0/orders").asInt()).isEqualTo(2);
        assertThat(products.at("/0/sales").asString()).isEqualTo("110.00");
        assertThat(products.at("/1/sales").asString()).isEqualTo("19.00");
        assertThat(report("categories", RANGE)).hasSize(2);

        JsonNode places = report("places", RANGE);
        assertThat(places.at("/0/kind").asString()).isEqualTo("DELIVERY");
        assertThat(places.at("/0/sales").asString()).isEqualTo("70.00");
        assertThat(places.at("/1/kind").asString()).isEqualTo("BRANCH");
        assertThat(places.at("/1/orders").asInt()).isEqualTo(2);
    }

    @Test
    void campaignsAndCodesShowWhatTheyCostAndSold() throws Exception {
        JsonNode campaigns = report("campaigns", RANGE);
        assertThat(campaigns).hasSize(1);
        assertThat(campaigns.at("/0/name").asString()).isEqualTo("Yaz");
        assertThat(campaigns.at("/0/orders").asInt()).isEqualTo(2);
        assertThat(campaigns.at("/0/discount").asString()).isEqualTo("9.00");
        assertThat(campaigns.at("/0/sales").asString()).isEqualTo("79.00");

        JsonNode codes = report("promo-codes", RANGE);
        assertThat(codes).hasSize(1);
        assertThat(codes.at("/0/code").asString()).isEqualTo("SPRING");
        assertThat(codes.at("/0/discount").asString()).isEqualTo("2.00");
        assertThat(codes.at("/0/customers").asInt()).isEqualTo(1);
        assertThat(codes.at("/0/sales").asString()).isEqualTo("70.00");
    }

    @Test
    void refundsAreShownBesideTheSales() throws Exception {
        UUID order = id(place(aysel, pickup(branch, "36.00", Map.of(figure, 1))));
        data(by(aysel, post(MINE + "/" + order + "/payment")), 200);
        String reference =
                jdbc.queryForObject("select reference from payments where order_id = ?", String.class, order);
        UUID payment = jdbc.queryForObject("select id from payments where order_id = ?", UUID.class, order);
        provider.becomes(reference, PaymentProvider.State.PAID);
        data(post("/payments/" + payment + "/callback"), 200);
        Map<String, Object> refund = Map.of("requestId", UUID.randomUUID(), "goods", "6.00", "reason", "Broken");
        data(as(Role.STAFF, body(post(ADMIN + "/" + order + "/refunds"), refund)), 201);

        JsonNode report = report("sales", "");
        assertThat(report.get("orders").asInt()).isEqualTo(1);
        assertThat(report.get("sales").asString()).isEqualTo("36.00");
        assertThat(report.get("refundedGoods").asString()).isEqualTo("6.00");
        assertThat(report("sales", RANGE).get("refundedGoods").asString()).isEqualTo("0.00");
    }

    @Test
    void theWishlistReportCountsPeople() throws Exception {
        UUID product = jdbc.queryForObject("select product_id from product_variants where id = ?", UUID.class, figure);
        for (User user : List.of(aysel, kamran)) {
            data(by(user, put("/favourites/" + product)), 200);
        }
        JsonNode demand = report("wishlist", "");
        assertThat(demand).hasSize(1);
        assertThat(demand.at("/0/favourites").asInt()).isEqualTo(2);
        assertThat(demand.at("/0/stockAlerts").asInt()).isZero();
    }

    @Test
    void longPeriodsAreGroupedByMonthAndTheLengthIsLimited() throws Exception {
        JsonNode year = report("sales", "?from=2026-01-15&to=2026-12-31");
        assertThat(year.get("step").asString()).isEqualTo("MONTH");
        assertThat(year.get("points")).hasSize(12);
        assertThat(year.at("/points/2/sales").asString()).isEqualTo("129.00");
        assertThat(total(year.get("points"))).isEqualByComparingTo(year.get("sales").asString());

        data(as(Role.STAFF, get("/admin/analytics/sales?from=2025-01-01&to=2026-12-31")), 400);
        data(as(Role.STAFF, get("/admin/analytics/sales?from=2026-03-02&to=2026-03-01")), 400);
        data(as(Role.STAFF, get("/admin/analytics/sales?from=march")), 400);
        data(as(Role.CUSTOMER, get("/admin/analytics/sales")), 403);
    }

    private JsonNode report(String name, String range) throws Exception {
        return data(as(Role.STAFF, get("/admin/analytics/" + name + range)), 200);
    }

    private static BigDecimal total(JsonNode rows) {
        BigDecimal sum = BigDecimal.ZERO;
        for (JsonNode row : rows) {
            sum = sum.add(new BigDecimal(row.get("sales").asString()));
        }
        return sum;
    }

    private static Object at(String instant) {
        return Instant.parse(instant).atOffset(ZoneOffset.UTC);
    }

    private void paidAt(String instant, JsonNode order) {
        jdbc.update("update orders set status = 'COMPLETED', paid_at = ? where id = ?", at(instant), id(order));
    }

    private static Map<String, Object> campaign() {
        Map<String, Object> campaign = new HashMap<>();
        campaign.put("name", text("Yaz"));
        campaign.put("discountType", "PERCENT");
        campaign.put("discountValue", "10");
        campaign.put("scope", "ALL");
        campaign.put("targetIds", List.of());
        campaign.put("startsAt", in(-1).toString());
        campaign.put("endsAt", in(1).toString());
        campaign.put("active", true);
        return campaign;
    }

    private static Map<String, Object> promo() {
        Map<String, Object> promo = new HashMap<>();
        promo.put("code", "SPRING");
        promo.put("discountType", "AMOUNT");
        promo.put("discountValue", "2");
        promo.put("minTotal", "0");
        promo.put("withCampaigns", true);
        promo.put("startsAt", in(-1).toString());
        promo.put("active", true);
        return promo;
    }
}
