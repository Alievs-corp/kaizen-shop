package az.kaizenshop.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import tools.jackson.databind.JsonNode;

class CheckoutTest extends OrderTest {

    private User aysel;
    private UUID branch;

    @BeforeEach
    void seed() throws Exception {
        aysel = customer(1);
        branch = branch();
    }

    @Test
    void anOrderKeepsItsPricesAndReservesTheStock() throws Exception {
        UUID figure = item("figure", "49.90", 5);
        JsonNode placed = place(aysel, pickup(branch, "99.80", Map.of(figure, 2)));

        assertThat(placed.get("status").asString()).isEqualTo("PENDING_PAYMENT");
        assertThat(placed.get("number").asLong()).isGreaterThan(10_000);
        assertThat(placed.at("/branch/name").asString()).isEqualTo("Mərkəz");
        assertThat(placed.at("/branch/address").asString()).doesNotStartWith(",").doesNotEndWith(", ");
        assertThat(placed.get("contactPhone").asString()).isEqualTo("+994501112233");
        assertThat(placed.get("reservedUntil").isNull()).isFalse();
        assertThat(stock(figure)).isEqualTo(3);

        jdbc.update("update product_variants set price = 70, name_az = 'New' where id = ?", figure);
        JsonNode later = order(aysel, id(placed));
        assertThat(later.get("total").asString()).isEqualTo("99.80");
        assertThat(later.at("/items/0/unitPrice").asString()).isEqualTo("49.90");
        assertThat(later.at("/items/0/variantName").asString()).isEmpty();
        assertThat(later.at("/history/0/status").asString()).isEqualTo("PENDING_PAYMENT");
    }

    @Test
    void deliveryAddsTheFeeOfItsZoneUntilTheOrderIsLargeEnough() throws Exception {
        UUID figure = item("figure", "40.00", 9);
        UUID zone = zone("5.00", "100.00");
        mvc.perform(get("/delivery/zones"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].fee").value("5.00"));

        JsonNode small = place(aysel, delivery(zone, "45.00", Map.of(figure, 1)));
        assertThat(small.get("deliveryFee").asString()).isEqualTo("5.00");
        assertThat(small.at("/delivery/zone").asString()).isEqualTo("Bakı");
        assertThat(place(aysel, delivery(zone, "120.00", Map.of(figure, 3))).get("deliveryFee").asString())
                .isEqualTo("0.00");

        jdbc.update("update delivery_zones set active = false");
        rejected(delivery(zone, "45.00", Map.of(figure, 1)), 400, "delivery.zoneId");
    }

    @Test
    void theFirstOrderFillsTheProfileAndLaterOnesKeepIt() throws Exception {
        UUID figure = item("figure", "40.00", 9);
        UUID zone = zone("0.00", null);
        User murad = users.createWithEmail("murad@example.com", "hash", "az");

        place(murad, delivery(zone, "40.00", Map.of(figure, 1)));
        assertThat(profile(murad).get("name").asString()).isEqualTo("Aysel");
        assertThat(profile(murad).get("phone").asString()).isEqualTo("+994501112233");
        JsonNode saved = addresses(murad);
        assertThat(saved.size()).isEqualTo(1);
        assertThat(saved.at("/0/line").asString()).isEqualTo("Nizami 24");
        assertThat(saved.at("/0/isDefault").asBoolean()).isTrue();

        Map<String, Object> gift = delivery(zone, "40.00", Map.of(figure, 1));
        gift.put("contactName", "Leyla");
        gift.put("contactPhone", "+994552223344");
        gift.put("delivery", Map.of("zoneId", zone, "city", "BAKI", "line", "nizami 24"));
        place(murad, gift);
        assertThat(profile(murad).get("name").asString()).isEqualTo("Aysel");
        assertThat(profile(murad).get("phone").asString()).isEqualTo("+994501112233");
        assertThat(addresses(murad).size()).isEqualTo(1);
    }

    @Test
    void aRefusedOrderLeavesTheProfileAlone() throws Exception {
        UUID figure = item("figure", "40.00", 9);
        User murad = users.createWithEmail("murad@example.com", "hash", "az");

        data(by(murad, body(post(ORDERS), pickup(branch, "39.00", Map.of(figure, 1)))), 409);

        assertThat(profile(murad).get("name").isNull()).isTrue();
        assertThat(profile(murad).get("phone").isNull()).isTrue();
    }

    private JsonNode profile(User user) throws Exception {
        return data(by(user, get("/me")), 200);
    }

    private JsonNode addresses(User user) throws Exception {
        return data(by(user, get("/me/addresses")), 200);
    }

    @Test
    void thePreviewShowsTheTotalThatTheOrderExpects() throws Exception {
        UUID figure = item("figure", "40.00", 9);
        UUID zone = zone("5.00", "100.00");
        Map<String, Object> cart = Map.of("items", List.of(Map.of("variantId", figure, "quantity", 1)));

        JsonNode picked = preview(Map.of("cart", cart));
        assertThat(picked.get("deliveryFee").asString()).isEqualTo("0.00");
        assertThat(picked.get("total").asString()).isEqualTo("40.00");

        JsonNode delivered = preview(Map.of("cart", cart, "zoneId", zone));
        assertThat(delivered.get("deliveryFee").asString()).isEqualTo("5.00");
        assertThat(delivered.at("/quote/total").asString()).isEqualTo("40.00");
        String total = delivered.get("total").asString();
        assertThat(place(aysel, delivery(zone, total, Map.of(figure, 1))).get("total").asString()).isEqualTo(total);

        Map<String, Object> large = Map.of("items", List.of(Map.of("variantId", figure, "quantity", 3)));
        assertThat(preview(Map.of("cart", large, "zoneId", zone)).get("total").asString()).isEqualTo("120.00");

        long placed = count("orders");
        data(by(aysel, body(post(ORDERS + "/preview"), Map.of("cart", cart, "zoneId", UUID.randomUUID()))), 400);
        mvc.perform(body(post(ORDERS + "/preview"), Map.of("cart", cart))).andExpect(status().isUnauthorized());
        assertThat(count("orders")).isEqualTo(placed);
        assertThat(stock(figure)).isEqualTo(8);
    }

    private JsonNode preview(Map<String, Object> request) throws Exception {
        return data(by(aysel, body(post(ORDERS + "/preview"), request)), 200);
    }

    @Test
    void anOrderThatDiffersFromWhatWasShownIsNotPlaced() throws Exception {
        UUID figure = item("figure", "10.00", 2);
        rejected(pickup(branch, "9.99", Map.of(figure, 1)), 409, null);
        rejected(pickup(branch, "30.00", Map.of(figure, 3)), 409, null);
        rejected(pickup(branch, "10.00", Map.of(UUID.randomUUID(), 1)), 409, null);
        jdbc.update("update products set status = 'ARCHIVED'");
        rejected(pickup(branch, "10.00", Map.of(figure, 1)), 409, null);
        assertThat(count("orders")).isZero();
        assertThat(stock(figure)).isEqualTo(2);
    }

    @Test
    void thePlaceIsChecked() throws Exception {
        UUID figure = item("figure", "10.00", 2);
        rejected(pickup(null, "10.00", Map.of(figure, 1)), 400, "branchId");
        rejected(pickup(UUID.randomUUID(), "10.00", Map.of(figure, 1)), 400, "branchId");
        Map<String, Object> nowhere = delivery(UUID.randomUUID(), "10.00", Map.of(figure, 1));
        rejected(nowhere, 400, "delivery.zoneId");
        nowhere.remove("delivery");
        rejected(nowhere, 400, "delivery");
        mvc.perform(body(post(ORDERS), pickup(branch, "10.00", Map.of(figure, 1))))
                .andExpect(status().isUnauthorized());
        Map<String, Object> unreadable = pickup(branch, "10.00", Map.of(figure, 1));
        unreadable.put("contactName", "\u200B");
        rejected(unreadable, 400, "contactName");
        unreadable.put("contactName", "Aysel");
        unreadable.put("contactPhone", "12");
        rejected(unreadable, 400, "contactPhone");
        assertThat(stock(figure)).isEqualTo(2);
    }

    @Test
    void repeatingARequestPlacesOneOrder() throws Exception {
        UUID figure = item("figure", "10.00", 50);
        Map<String, Object> request = pickup(branch, "10.00", Map.of(figure, 1));
        String token = "Bearer " + accessToken(aysel.getId(), Role.CUSTOMER);
        List<Integer> answers = together(Collections.nCopies(6, () -> placeAs(token, request)));

        assertThat(answers).containsOnly(201);
        assertThat(count("orders")).isEqualTo(1);
        assertThat(stock(figure)).isEqualTo(49);
    }

    @Test
    void twoShoppersCannotBuyTheLastItem() throws Exception {
        UUID last = item("last", "10.00", 1);
        List<Callable<Integer>> buyers = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            String token = "Bearer " + accessToken(customer(10 + i).getId(), Role.CUSTOMER);
            buyers.add(() -> placeAs(token, pickup(branch, "10.00", Map.of(last, 1))));
        }
        List<Integer> answers = together(buyers);

        assertThat(answers.stream().filter(answer -> answer == 201)).hasSize(1);
        assertThat(answers.stream().filter(answer -> answer == 409)).hasSize(7);
        assertThat(stock(last)).isZero();
        assertThat(count("orders")).isEqualTo(1);
    }

    @Test
    void ordersWithTheSameItemsInAnotherOrderDoNotBlockEachOther() throws Exception {
        UUID first = item("first", "10.00", 100);
        UUID second = item("second", "10.00", 100);
        List<Callable<Integer>> buyers = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            String token = "Bearer " + accessToken(customer(30 + i).getId(), Role.CUSTOMER);
            Map<UUID, Integer> items = new LinkedHashMap<>();
            items.put(i % 2 == 0 ? first : second, 1);
            items.put(i % 2 == 0 ? second : first, 1);
            buyers.add(() -> placeAs(token, pickup(branch, "20.00", items)));
        }
        assertThat(together(buyers)).containsOnly(201);
        assertThat(stock(first)).isEqualTo(90);
        assertThat(stock(second)).isEqualTo(90);
    }

    @Test
    void unpaidOrdersCannotHoldTheStockWithoutLimit() throws Exception {
        UUID figure = item("figure", "10.00", 10);
        for (int i = 0; i < 3; i++) {
            place(aysel, pickup(branch, "10.00", Map.of(figure, 1)));
        }
        rejected(pickup(branch, "10.00", Map.of(figure, 1)), 409, null);
        assertThat(stock(figure)).isEqualTo(7);
    }

    @Test
    void offersAreTakenWithTheOrderAndSharedBetweenItsLines() throws Exception {
        UUID figure = item("figure", "33.33", 5);
        UUID manga = item("manga", "0.05", 5);
        bonuses(aysel, "10");
        promo("SAVE", "10");
        String certificate = create(
                        "/admin/certificates", Map.of("requestId", UUID.randomUUID(), "amount", "5"))
                .get("code")
                .asString();
        Map<UUID, Integer> items = new LinkedHashMap<>();
        items.put(figure, 1);
        items.put(manga, 1);
        Map<String, Object> request = pickup(branch, "15.04", items);
        request.put("promoCode", "save");
        request.put("bonuses", "10");
        request.put("certificateCode", certificate);
        JsonNode placed = place(aysel, request);

        assertThat(placed.get("promoDiscount").asString()).isEqualTo("3.34");
        assertThat(placed.get("bonusesUsed").asString()).isEqualTo("10.00");
        assertThat(placed.get("certificateUsed").asString()).isEqualTo("5.00");
        assertThat(balance(aysel)).isEqualTo("0.00");
        assertThat(jdbc.queryForObject("select sum(promo_discount) from order_lines", String.class)).isEqualTo("3.34");

        data(by(aysel, post(MINE + "/" + id(placed) + "/cancel")), 200);
        assertThat(balance(aysel)).isEqualTo("10.00");
        assertThat(jdbc.queryForObject("select balance from gift_certificates", String.class)).isEqualTo("5.00");
        assertThat(jdbc.queryForObject("select used_count from promo_codes", Integer.class)).isZero();
        assertThat(stock(figure)).isEqualTo(5);
    }

    @Test
    void anOfferThatNoLongerWorksStopsTheOrder() throws Exception {
        UUID figure = item("figure", "10.00", 5);
        Map<String, Object> request = pickup(branch, "10.00", Map.of(figure, 1));
        request.put("promoCode", "NOPE");
        rejected(request, 400, "promoCode");
        request.remove("promoCode");
        request.put("bonuses", "3");
        rejected(request, 400, "bonuses");
        request.put("bonuses", "0");
        request.put("certificateCode", "NOPE");
        rejected(request, 400, "certificateCode");
        assertThat(count("orders")).isZero();
        assertThat(stock(figure)).isEqualTo(5);
    }

    @Test
    void anOrderCoveredByBonusesIsPaidAtOnce() throws Exception {
        UUID figure = item("figure", "10.00", 5);
        bonuses(aysel, "10");
        Map<String, Object> request = pickup(branch, "0.00", Map.of(figure, 1));
        request.put("bonuses", "10");
        JsonNode placed = place(aysel, request);

        assertThat(placed.get("status").asString()).isEqualTo("PAID");
        assertThat(placed.get("history")).hasSize(2);
    }

    private void promo(String code, String percent) throws Exception {
        Map<String, Object> request = new HashMap<>();
        request.put("code", code);
        request.put("discountType", "PERCENT");
        request.put("discountValue", percent);
        request.put("minTotal", "0");
        request.put("withCampaigns", true);
        request.put("startsAt", in(-1).toString());
        request.put("active", true);
        create("/admin/promo-codes", request);
    }

    private void rejected(Map<String, Object> request, int expected, String field) throws Exception {
        var answer = mvc.perform(by(aysel, body(post(ORDERS), request))).andExpect(status().is(expected));
        if (field != null) {
            answer.andExpect(jsonPath("$.data['" + field + "']").exists());
        }
    }

    private int placeAs(String token, Map<String, Object> request) throws Exception {
        return mvc.perform(body(post(ORDERS), request).header(HttpHeaders.AUTHORIZATION, token))
                .andReturn()
                .getResponse()
                .getStatus();
    }
}
