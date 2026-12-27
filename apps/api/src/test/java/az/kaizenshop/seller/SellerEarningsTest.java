package az.kaizenshop.seller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.payment.PaymentProvider;
import az.kaizenshop.payment.PaymentProvider.Sent;
import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class SellerEarningsTest extends SellerTest {

    private static final String COMMISSION = "/admin/commission";

    private Category goods;
    private Category figures;
    private Shop ronin;
    private Shop akira;
    private UUID branch;
    private User buyer;
    private Product katana;
    private Product mask;
    private Product own;

    @BeforeEach
    void open() throws Exception {
        goods = category("goods", null);
        figures = category("figures", goods);
        ronin = shop("Ronin", 1);
        akira = shop("Akira", 2);
        branch = branch();
        buyer = customer(77);
        katana = stocked(ronin, "katana", figures, 50);
        mask = stocked(akira, "mask", figures, 50);
        own = product("own", figures, null, p -> variant(p, "", "10.00", 50));
        rates("10");
    }

    @AfterEach
    void theAccountAlwaysMatchesTheEntries() throws Exception {
        for (Shop shop : List.of(ronin, akira)) {
            JsonNode account = account(shop);
            BigDecimal entries = jdbc.queryForObject(
                    "select coalesce(sum(amount), 0) from seller_entries where seller_id = ?", BigDecimal.class, shop.id());
            assertThat(entries)
                    .isEqualByComparingTo(amount(account, "earned").subtract(amount(account, "paidOut")))
                    .isEqualByComparingTo(amount(account, "pending").add(amount(account, "available")));
        }
    }

    @Test
    void theClosestRateWins() throws Exception {
        assertThat(percentOfASale()).isEqualByComparingTo("10");
        rates("10", rate(goods, "12.5"));
        assertThat(percentOfASale()).isEqualByComparingTo("12.5");
        rates("10", rate(goods, "12.5"), rate(figures, "15"));
        assertThat(percentOfASale()).isEqualByComparingTo("15");
        own(ronin, "0");
        assertThat(percentOfASale()).isEqualByComparingTo("0");
        own(ronin, null);
        assertThat(percentOfASale()).isEqualByComparingTo("15");
    }

    @Test
    void theRateOfAnOrderDoesNotChangeAfterwards() throws Exception {
        UUID order = id(place(buyer, pickup(branch, "10.00", Map.of(variantOf(katana), 1))));
        rates("50");
        pay(order);
        money(ronin, "10.00", "1.00", "9.00", "9.00", "0.00", "0.00");
    }

    @Test
    void anOrderPlacedBeforeRatesExistedIsPaidWithoutCommission() throws Exception {
        UUID order = id(place(buyer, pickup(branch, "10.00", Map.of(variantOf(katana), 1))));
        jdbc.update("update order_lines set commission_percent = null where order_id = ?", order);
        pay(order);
        money(ronin, "10.00", "0.00", "10.00", "10.00", "0.00", "0.00");
    }

    @Test
    void onlyAdministratorsSetRatesAndBadOnesAreRefused() throws Exception {
        Map<String, Object> request = Map.of("defaultPercent", "5", "categories", List.of());
        data(as(Role.STAFF, get(COMMISSION)), 403);
        data(as(Role.STAFF, body(put(COMMISSION), request)), 403);
        data(as(Role.ADMIN, body(put(COMMISSION), Map.of("defaultPercent", "100.01", "categories", List.of()))), 400);
        data(as(Role.ADMIN, body(put(COMMISSION), Map.of("defaultPercent", "-1", "categories", List.of()))), 400);
        List<Map<String, Object>> twice = List.of(rate(goods, "1"), rate(goods, "2"));
        data(as(Role.ADMIN, body(put(COMMISSION), Map.of("defaultPercent", "5", "categories", twice))), 400);
        List<Map<String, Object>> unknown = List.of(Map.of("categoryId", UUID.randomUUID(), "percent", "1"));
        data(as(Role.ADMIN, body(put(COMMISSION), Map.of("defaultPercent", "5", "categories", unknown))), 400);
        assertThat(data(as(Role.ADMIN, get(COMMISSION)), 200).get("defaultPercent").asString()).isEqualTo("10.00");
    }

    @Test
    void theKaizenPromoCodeLowersTheBaseAndBonusesDoNot() throws Exception {
        create("/admin/promo-codes", promo("TEN", "10"));
        bonuses(buyer, "5");
        Map<String, Object> request = pickup(branch, "13.00", Map.of(variantOf(katana), 2));
        request.put("promoCode", "TEN");
        request.put("bonuses", "5");
        pay(id(place(buyer, request)));
        money(ronin, "18.00", "1.80", "16.20", "16.20", "0.00", "0.00");
    }

    @Test
    void eachSellerEarnsOnlyTheirPartAndKaizenGoodsEarnNobody() throws Exception {
        bought(cart(2, 3, 1), "60.00");
        money(ronin, "20.00", "2.00", "18.00", "18.00", "0.00", "0.00");
        money(akira, "30.00", "3.00", "27.00", "27.00", "0.00", "0.00");
    }

    @Test
    void anUnpaidOrderEarnsNothing() throws Exception {
        UUID order = id(place(buyer, pickup(branch, "10.00", Map.of(variantOf(katana), 1))));
        data(by(buyer, post(MINE + "/" + order + "/cancel")), 200);
        money(ronin, "0.00", "0.00", "0.00", "0.00", "0.00", "0.00");
    }

    @Test
    void moneyWaitsForTheOrderAndTheRefundWindow() throws Exception {
        UUID order = bought(Map.of(variantOf(katana), 1), "10.00");
        payOut(ronin, "0.01", 400);
        complete(order);
        money(ronin, "10.00", "1.00", "9.00", "9.00", "0.00", "0.00");
        Instant available = jdbc.queryForObject(
                        "select available_at from seller_sales where order_id = ?",
                        OffsetDateTime.class,
                        order)
                .toInstant();
        assertThat(Duration.between(Instant.now(), available).toHours()).isBetween(24L * 30 - 2, 24L * 30);
        release(order);
        money(ronin, "10.00", "1.00", "9.00", "0.00", "9.00", "0.00");
    }

    @Test
    void aMixedOrderNeedsTheReturnedItems() throws Exception {
        UUID order = bought(cart(2, 3, 1), "60.00");
        JsonNode items = data(as(Role.STAFF, get(ADMIN + "/" + order + "/payments")), 200).at("/refundable/items");
        assertThat(items).hasSize(3);

        refund(order, "10.00", null, 400);
        refund(order, "10.00", Map.of(line(order, katana), "9.99"), 400);
        refund(order, "20.01", Map.of(line(order, katana), "20.01"), 400);
        refund(order, "10.00", Map.of(UUID.randomUUID(), "10.00"), 400);
        assertThat(provider.refunds()).isEmpty();

        refund(order, "10.00", Map.of(line(order, katana), "10.00"), 201);
        money(ronin, "10.00", "1.00", "9.00", "9.00", "0.00", "0.00");
        money(akira, "30.00", "3.00", "27.00", "27.00", "0.00", "0.00");
        refund(order, "10.01", Map.of(line(order, katana), "10.01"), 400);

        refund(order, "50.00", null, 201);
        money(ronin, "0.00", "0.00", "0.00", "0.00", "0.00", "0.00");
        money(akira, "0.00", "0.00", "0.00", "0.00", "0.00", "0.00");
        assertThat(order(buyer, order).get("status").asString()).isEqualTo("REFUNDED");
    }

    @Test
    void oddPartsOfARefundNeverLoseAQepik() throws Exception {
        rates("33.33");
        UUID order = bought(Map.of(variantOf(katana), 1), "10.00");
        money(ronin, "10.00", "3.33", "6.67", "6.67", "0.00", "0.00");
        for (String part : List.of("3.33", "3.33", "0.01", "3.33")) {
            refund(order, part, null, 201);
        }
        money(ronin, "0.00", "0.00", "0.00", "0.00", "0.00", "0.00");
    }

    @Test
    void aRefusedRefundLeavesTheEarnings() throws Exception {
        UUID order = bought(Map.of(variantOf(katana), 1), "10.00");
        provider.answerRefunds(() -> Sent.refused("No"));
        refund(order, "10.00", null, 201);
        money(ronin, "10.00", "1.00", "9.00", "9.00", "0.00", "0.00");
    }

    @Test
    void ordersOfTheShopRefundWithoutItems() throws Exception {
        UUID order = bought(Map.of(variantOf(own), 2), "20.00");
        assertThat(data(as(Role.STAFF, get(ADMIN + "/" + order + "/payments")), 200).at("/refundable/items"))
                .isEmpty();
        refund(order, "5.00", null, 201);
        assertThat(jdbc.queryForObject("select count(*) from payment_refund_items", Integer.class)).isZero();
    }

    @Test
    void aPayoutIsLimitedRepeatableAndCanBeCancelled() throws Exception {
        UUID order = bought(Map.of(variantOf(katana), 2), "20.00");
        complete(order);
        release(order);
        payOut(ronin, "18.01", 400);
        Map<String, Object> request = payout("10.00");
        String path = SELLERS + "/" + ronin.id() + "/payouts";
        data(as(Role.STAFF, body(post(path), request)), 403);
        data(as(Role.ADMIN, body(post(path), request)), 201);
        data(as(Role.ADMIN, body(post(path), request)), 201);
        money(ronin, "20.00", "2.00", "18.00", "0.00", "8.00", "10.00");
        request.put("amount", "9.00");
        data(as(Role.ADMIN, body(post(path), request)), 409);
        data(as(Role.ADMIN, body(post(SELLERS + "/" + akira.id() + "/payouts"), payout("0.01"))), 400);

        JsonNode entry = data(by(ronin, get("/seller/entries").param("kind", "PAYOUT")), 200).at("/content/0");
        String cancel = path + "/" + entry.get("id").asString() + "/cancel";
        data(as(Role.ADMIN, post(SELLERS + "/" + akira.id() + "/payouts/" + entry.get("id").asString() + "/cancel")), 404);
        data(as(Role.ADMIN, post(cancel)), 200);
        data(as(Role.ADMIN, post(cancel)), 200);
        money(ronin, "20.00", "2.00", "18.00", "0.00", "18.00", "0.00");
        assertThat(data(by(ronin, get("/seller/entries").param("kind", "PAYOUT")), 200)
                        .at("/content/0/cancelled")
                        .asBoolean())
                .isTrue();
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action in ('SELLER_PAYOUT', 'SELLER_PAYOUT_CANCEL')",
                        Integer.class))
                .isEqualTo(2);
    }

    @Test
    void payoutsAtOnceNeverExceedTheBalance() throws Exception {
        UUID order = bought(Map.of(variantOf(katana), 2), "20.00");
        complete(order);
        release(order);
        String token = bearer(Role.ADMIN);
        List<Callable<Integer>> calls = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            Map<String, Object> request = payout("10.00");
            calls.add(() -> mvc.perform(body(post(SELLERS + "/" + ronin.id() + "/payouts"), request)
                            .header("Authorization", token))
                    .andReturn()
                    .getResponse()
                    .getStatus());
        }
        assertThat(together(calls)).containsOnlyOnce(201);
        money(ronin, "20.00", "2.00", "18.00", "0.00", "8.00", "10.00");
    }

    @Test
    void aSellerReadsOnlyTheirOwnMoney() throws Exception {
        bought(cart(2, 3, 1), "60.00");
        String token = ronin.token();
        for (String path : List.of("/account", "/entries", "/statistics")) {
            data(get(SELLERS + "/" + akira.id() + path).header("Authorization", token), 403);
        }
        JsonNode entries = data(by(ronin, get("/seller/entries")), 200);
        assertThat(entries.get("totalElements").asInt()).isEqualTo(1);
        assertThat(entries.at("/content/0/amount").asString()).isEqualTo("18.00");

        String number = entries.at("/content/0/orderNumber").asString();
        assertThat(found("?q=" + number + "&kind=SALE&sort=amount_desc")).isEqualTo(1);
        assertThat(found("?q=" + number + "&kind=PAYOUT")).isZero();
        assertThat(found("?q=1" + number)).isZero();
        assertThat(found("?q=abc")).isZero();

        JsonNode statistics = data(by(ronin, get("/seller/statistics")), 200);
        assertThat(statistics.get("orders").asInt()).isEqualTo(1);
        assertThat(statistics.get("items").asInt()).isEqualTo(2);
        assertThat(statistics.get("goods").asString()).isEqualTo("20.00");
        assertThat(statistics.get("earned").asString()).isEqualTo("18.00");
        assertThat(statistics.get("products")).hasSize(1);
        assertThat(statistics.at("/products/0/name").asString()).isEqualTo(katana.getName().az());
        JsonNode old = data(by(ronin, get("/seller/statistics").param("from", "2020-01-01").param("to", "2020-01-31")), 200);
        assertThat(old.get("orders").asInt()).isZero();
        assertThat(old.get("goods").asString()).isEqualTo("0.00");
    }

    private Map<UUID, Integer> cart(int katanas, int masks, int owns) {
        Map<UUID, Integer> cart = new LinkedHashMap<>();
        cart.put(variantOf(katana), katanas);
        cart.put(variantOf(mask), masks);
        cart.put(variantOf(own), owns);
        return cart;
    }

    private UUID bought(Map<UUID, Integer> items, String total) throws Exception {
        UUID order = id(place(buyer, pickup(branch, total, items)));
        pay(order);
        return order;
    }

    private void pay(UUID order) throws Exception {
        data(by(buyer, post(MINE + "/" + order + "/payment")), 200);
        Map<String, Object> payment = jdbc.queryForMap("select id, reference from payments where order_id = ?", order);
        provider.becomes(payment.get("reference").toString(), PaymentProvider.State.PAID);
        data(post("/payments/" + payment.get("id") + "/callback"), 200);
    }

    private void complete(UUID order) throws Exception {
        for (String status : List.of("PREPARING", "READY", "COMPLETED")) {
            data(as(Role.STAFF, body(patch(ADMIN + "/" + order + "/status"), Map.of("status", status))), 200);
        }
    }

    private void release(UUID order) {
        jdbc.update("update seller_sales set available_at = sold_at where order_id = ?", order);
    }

    private UUID line(UUID order, Product product) {
        return jdbc.queryForObject(
                "select id from order_lines where order_id = ? and product_id = ?", UUID.class, order, product.getId());
    }

    private void refund(UUID order, String value, Map<UUID, String> items, int expected) throws Exception {
        Map<String, Object> request = new HashMap<>();
        request.put("requestId", UUID.randomUUID());
        request.put("goods", value);
        request.put("reason", "Broken");
        if (items != null) {
            request.put(
                    "items",
                    items.entrySet().stream()
                            .map(item -> Map.of("lineId", item.getKey(), "amount", item.getValue()))
                            .toList());
        }
        data(as(Role.STAFF, body(post(ADMIN + "/" + order + "/refunds"), request)), expected);
    }

    private static Map<String, Object> payout(String amount) {
        Map<String, Object> request = new HashMap<>();
        request.put("requestId", UUID.randomUUID());
        request.put("amount", amount);
        request.put("note", "Bank transfer 15");
        return request;
    }

    private void payOut(Shop shop, String amount, int expected) throws Exception {
        data(as(Role.ADMIN, body(post(SELLERS + "/" + shop.id() + "/payouts"), payout(amount))), expected);
    }

    @SafeVarargs
    private void rates(String percent, Map<String, Object>... categories) throws Exception {
        Map<String, Object> request = Map.of("defaultPercent", percent, "categories", List.of(categories));
        data(as(Role.ADMIN, body(put(COMMISSION), request)), 200);
    }

    private static Map<String, Object> rate(Category category, String percent) {
        return Map.of("categoryId", category.getId(), "percent", percent);
    }

    private void own(Shop shop, String percent) throws Exception {
        Map<String, Object> request = new HashMap<>();
        request.put("name", "Ronin");
        request.put("active", true);
        request.put("commissionPercent", percent);
        data(as(Role.ADMIN, body(put(SELLERS + "/" + shop.id()), request)), 200);
    }

    private BigDecimal percentOfASale() throws Exception {
        UUID order = bought(Map.of(variantOf(katana), 1), "10.00");
        return jdbc.queryForObject("select percent from seller_sales where order_id = ?", BigDecimal.class, order);
    }

    private int found(String query) throws Exception {
        return data(by(ronin, get("/seller/entries" + query)), 200)
                .get("totalElements")
                .asInt();
    }

    private JsonNode account(Shop shop) throws Exception {
        return data(by(shop, get("/seller/account")), 200);
    }

    private static BigDecimal amount(JsonNode account, String field) {
        return new BigDecimal(account.get(field).asString());
    }

    private void money(
            Shop shop, String goods, String commission, String earned, String pending, String available, String paidOut)
            throws Exception {
        JsonNode account = account(shop);
        assertThat(List.of("goods", "commission", "earned", "pending", "available", "paidOut").stream()
                        .map(field -> account.get(field).asString())
                        .toList())
                .containsExactly(goods, commission, earned, pending, available, paidOut);
        assertThat(data(as(Role.ADMIN, get(SELLERS + "/" + shop.id() + "/account")), 200)).isEqualTo(account);
    }

    private static Map<String, Object> promo(String code, String percent) {
        Map<String, Object> promo = new HashMap<>();
        promo.put("code", code);
        promo.put("discountType", "PERCENT");
        promo.put("discountValue", percent);
        promo.put("minTotal", "0");
        promo.put("withCampaigns", true);
        promo.put("startsAt", in(-1));
        promo.put("active", true);
        return promo;
    }
}
