package az.kaizenshop.order;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import az.kaizenshop.security.Role;
import az.kaizenshop.support.CustomerTest;
import az.kaizenshop.user.User;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.JsonNode;

public abstract class OrderTest extends CustomerTest {

    protected static final String ORDERS = "/orders";
    protected static final String MINE = "/me/orders";
    protected static final String ADMIN = "/admin/orders";

    @Autowired
    protected OrderService orders;

    protected UUID item(String slug, String price, int stock) {
        return product(slug, category(slug + "-category", null), null, p -> variant(p, "", price, stock))
                .getVariants()
                .getFirst()
                .getId();
    }

    protected UUID branch() throws Exception {
        return id(create(
                "/admin/branches",
                Map.of("name", "Mərkəz", "address", "Nizami 1", "city", "Bakı", "latitude", 40.4, "longitude", 49.8)));
    }

    protected UUID zone(String fee, String freeFrom) throws Exception {
        Map<String, Object> zone = new HashMap<>();
        zone.put("name", text("Bakı"));
        zone.put("fee", fee);
        zone.put("freeFrom", freeFrom);
        zone.put("active", true);
        return id(create("/admin/delivery-zones", zone));
    }

    protected static Map<String, Object> pickup(UUID branch, String total, Map<UUID, Integer> items) {
        Map<String, Object> request = new HashMap<>();
        request.put("requestId", UUID.randomUUID());
        request.put(
                "items",
                items.entrySet().stream()
                        .map(item -> Map.of("variantId", item.getKey(), "quantity", item.getValue()))
                        .toList());
        request.put("contactName", "Aysel");
        request.put("contactPhone", "+994 50 111 22 33");
        request.put("fulfilment", "PICKUP");
        request.put("branchId", branch);
        request.put("expectedTotal", total);
        return request;
    }

    protected static Map<String, Object> delivery(UUID zone, String total, Map<UUID, Integer> items) {
        Map<String, Object> request = pickup(null, total, items);
        request.remove("branchId");
        request.put("fulfilment", "DELIVERY");
        request.put("delivery", Map.of("zoneId", zone, "city", "Bakı", "line", "Nizami 24"));
        return request;
    }

    protected JsonNode place(User user, Map<String, Object> request) throws Exception {
        return data(by(user, body(post(ORDERS), request)), 201);
    }

    protected JsonNode order(User user, UUID id) throws Exception {
        return data(by(user, get(MINE + "/" + id)), 200);
    }

    protected int stock(UUID variant) {
        return jdbc.queryForObject("select stock from product_variants where id = ?", Integer.class, variant);
    }

    protected void bonuses(User user, String amount) throws Exception {
        Map<String, Object> rules = new HashMap<>();
        rules.put("active", true);
        rules.put("earnPercent", "5");
        rules.put("maxSpendPercent", "100");
        rules.put("minSpendTotal", "0");
        rules.put("referrerBonus", "0");
        rules.put("refereeBonus", "0");
        rules.put("ranks", List.of());
        data(as(Role.ADMIN, body(put("/admin/loyalty/rules"), rules)), 200);
        data(
                as(
                        Role.ADMIN,
                        body(
                                post("/admin/loyalty/accounts/" + user.getId() + "/adjustments"),
                                Map.of("requestId", UUID.randomUUID(), "amount", amount, "note", "Start"))),
                200);
    }

    protected String balance(User user) throws Exception {
        return data(by(user, get("/me/bonuses")), 200).get("balance").asString();
    }
}
