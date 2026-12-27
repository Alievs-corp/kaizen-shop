package az.kaizenshop.seller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.order.OrderStatus;
import az.kaizenshop.user.User;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class SellerOrderApiTest extends SellerTest {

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
        figures = category("figures", null);
        ronin = shop("Ronin", 1);
        akira = shop("Akira", 2);
        branch = branch();
        buyer = customer(77);
        katana = stocked(ronin, "katana", figures, 50);
        mask = stocked(akira, "mask", figures, 50);
        own = product("own", figures, null, p -> variant(p, "", "10.00", 50));
    }

    @Test
    void showsOnlyTheSellersLinesAndNothingAboutTheCustomer() throws Exception {
        Map<UUID, Integer> cart = new LinkedHashMap<>();
        cart.put(variantOf(katana), 2);
        cart.put(variantOf(mask), 3);
        cart.put(variantOf(own), 1);
        JsonNode order = bought(cart, "60.00");

        String answer = mvc.perform(by(ronin, get(SOLD))).andReturn().getResponse().getContentAsString();
        JsonNode page = json.readTree(answer).get("data");

        assertThat(page.get("totalElements").asInt()).isEqualTo(1);
        JsonNode sold = page.at("/content/0");
        assertThat(sold.propertyNames())
                .containsExactlyInAnyOrder("orderNumber", "orderedAt", "status", "fulfilment", "items");
        assertThat(sold.get("orderNumber").asLong()).isEqualTo(order.get("number").asLong());
        assertThat(sold.get("status").asString()).isEqualTo("PAID");
        assertThat(sold.get("fulfilment").asString()).isEqualTo("PICKUP");
        assertThat(sold.get("items")).hasSize(1);
        assertThat(sold.at("/items/0").propertyNames())
                .containsExactlyInAnyOrder("lineId", "name", "variantName", "image", "quantity");
        assertThat(sold.at("/items/0/name").asString()).isEqualTo("katana az");
        assertThat(sold.at("/items/0/quantity").asInt()).isEqualTo(2);
        assertThat(answer)
                .doesNotContain(
                        "Aysel", "501112233", buyer.getPhone(), buyer.getId().toString(), "60.00", "mask",
                        order.get("id").asString());
        assertThat(data(by(akira, get(SOLD)), 200).at("/content/0/items/0/name").asString()).isEqualTo("mask az");
    }

    @Test
    void ordersWithoutTheSellersGoodsAreInvisible() throws Exception {
        JsonNode order = bought(Map.of(variantOf(mask), 1), "10.00");

        assertThat(numbers(ronin, get(SOLD))).isEmpty();
        assertThat(numbers(ronin, get(SOLD).param("q", order.get("number").asString()))).isEmpty();
        assertThat(numbers(akira, get(SOLD))).containsExactly(order.get("number").asLong());
    }

    @Test
    void unpaidOrdersStayHidden() throws Exception {
        JsonNode waiting = place(buyer, pickup(branch, "10.00", Map.of(variantOf(katana), 1)));
        assertThat(numbers(ronin, get(SOLD))).isEmpty();
        assertThat(numbers(ronin, get(SOLD).param("status", "PENDING_PAYMENT"))).isEmpty();
        data(by(buyer, post(MINE + "/" + id(waiting) + "/cancel")), 200);
        assertThat(numbers(ronin, get(SOLD))).isEmpty();

        JsonNode paid = bought(Map.of(variantOf(katana), 1), "10.00");
        for (OrderStatus status : OrderStatus.values()) {
            jdbc.update("update orders set status = ? where id = ?", status.name(), id(paid));
            boolean visible = status.bought() || status == OrderStatus.REFUNDED;
            assertThat(numbers(ronin, get(SOLD))).as(status.name()).hasSize(visible ? 1 : 0);
            assertThat(numbers(ronin, get(SOLD).param("status", status.name())))
                    .as(status.name())
                    .hasSize(visible ? 1 : 0);
        }
    }

    @Test
    void aSaleStaysWithTheSellerItWasMadeFor() throws Exception {
        JsonNode before = bought(Map.of(variantOf(katana), 1), "10.00");
        jdbc.update("update products set seller_id = ? where id = ?", akira.id(), katana.getId());
        JsonNode after = bought(Map.of(variantOf(katana), 1), "10.00");

        assertThat(numbers(ronin, get(SOLD))).containsExactly(before.get("number").asLong());
        assertThat(numbers(akira, get(SOLD))).containsExactly(after.get("number").asLong());
        assertThat(sellerOf("order_lines", UUID.fromString(before.at("/items/0/id").asString())))
                .isEqualTo(ronin.id().toString());
    }

    @Test
    void goodsOfTheShopCarryNoSeller() throws Exception {
        JsonNode order = bought(Map.of(variantOf(own), 1), "10.00");

        assertThat(sellerOf("order_lines", UUID.fromString(order.at("/items/0/id").asString()))).isNull();
    }

    @Test
    void findsByNumberDateAndPageNewestFirst() throws Exception {
        List<Long> numbers = new ArrayList<>();
        for (int day = 1; day <= 3; day++) {
            JsonNode order = bought(Map.of(variantOf(katana), 1), "10.00");
            jdbc.update(
                    "update orders set created_at = ? where id = ?",
                    OffsetDateTime.parse("2026-05-0" + day + "T10:00:00Z"),
                    id(order));
            numbers.add(order.get("number").asLong());
        }

        assertThat(numbers(ronin, get(SOLD))).containsExactlyElementsOf(numbers.reversed());
        assertThat(numbers(ronin, get(SOLD).param("size", "2").param("page", "1")))
                .containsExactly(numbers.getFirst());
        assertThat(numbers(ronin, get(SOLD).param("q", " #" + numbers.get(1)))).containsExactly(numbers.get(1));
        assertThat(numbers(ronin, get(SOLD).param("q", "Aysel"))).isEmpty();
        assertThat(numbers(ronin, get(SOLD).param("q", "501112233"))).isEmpty();
        assertThat(numbers(
                        ronin,
                        get(SOLD).param("from", "2026-05-02T10:00:00Z").param("to", "2026-05-03T10:00:00Z")))
                .containsExactly(numbers.get(1));
    }

    private JsonNode bought(Map<UUID, Integer> items, String total) throws Exception {
        JsonNode order = place(buyer, pickup(branch, total, items));
        assertThat(orders.markPaid(id(order))).isTrue();
        return order;
    }

    private List<Long> numbers(Shop shop, MockHttpServletRequestBuilder request) throws Exception {
        return data(by(shop, request), 200).get("content").valueStream()
                .map(order -> order.get("orderNumber").asLong())
                .toList();
    }
}
