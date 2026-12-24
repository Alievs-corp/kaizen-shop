package az.kaizenshop.cart;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.support.ApiTest;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

class CartQuoteApiTest extends ApiTest {

    private record Item(UUID variantId, Integer quantity) {
    }

    @BeforeEach
    void seed() {
        Category things = category("things", null);
        product("keychain", things, null, p -> variant(p, "", "8.50", 60));
        product("manga", things, null, p -> variant(p, "", "12.90", 50));
        product("sticker", things, null, p -> variant(p, "", "0.10", 100));
        product("lamp", things, null, p -> variant(p, "", "45.00", 3));
        product("plush", things, null, p -> variant(p, "", "42.00", 0));
        product("draft", things, null, p -> {
            p.setStatus(ProductStatus.DRAFT);
            variant(p, "", "10.00", 5);
        });
        product("retired", things, null, p -> variant(p, "", "10.00", 5).setActive(false));
    }

    @Test
    void addsMoneyExactlyAndSendsItAsStrings() throws Exception {
        JsonNode quote = data(quote(item("keychain", 3), item("manga", 2), item("sticker", 3)));

        assertThat(quote.get("lines").get(0).get("unitPrice").asString()).isEqualTo("8.50");
        assertThat(quote.get("lines").get(0).get("lineTotal").asString()).isEqualTo("25.50");
        assertThat(quote.get("lines").get(1).get("lineTotal").asString()).isEqualTo("25.80");
        assertThat(quote.get("lines").get(2).get("lineTotal").asString()).isEqualTo("0.30");
        assertThat(quote.get("subtotal").isString()).isTrue();
        assertThat(quote.get("subtotal").asString()).isEqualTo("51.60");
        assertThat(quote.get("total").asString()).isEqualTo("51.60");
        assertThat(quote.get("currency").asString()).isEqualTo("AZN");
    }

    @Test
    void capsQuantitiesAtTheStock() throws Exception {
        quote(item("lamp", 10), item("plush", 2))
                .andExpect(jsonPath("$.data.lines[0].quantity").value(3))
                .andExpect(jsonPath("$.data.lines[0].availableQuantity").value(3))
                .andExpect(jsonPath("$.data.lines[0].lineTotal").value("135.00"))
                .andExpect(jsonPath("$.data.lines[0].stockStatus").value("LOW_STOCK"))
                .andExpect(jsonPath("$.data.lines[1].quantity").value(0))
                .andExpect(jsonPath("$.data.lines[1].lineTotal").value("0.00"))
                .andExpect(jsonPath("$.data.lines[1].stockStatus").value("OUT_OF_STOCK"))
                .andExpect(jsonPath("$.data.total").value("135.00"));
    }

    @Test
    void mergesRepeatedVariantsBeforeCapping() throws Exception {
        quote(item("lamp", 2), item("lamp", 2))
                .andExpect(jsonPath("$.data.lines.length()").value(1))
                .andExpect(jsonPath("$.data.lines[0].quantity").value(3));
    }

    @Test
    void dropsUnknownAndUnsellableVariants() throws Exception {
        quote(new Item(UUID.randomUUID(), 1), item("draft", 1), item("retired", 1), item("manga", 1))
                .andExpect(jsonPath("$.data.lines.length()").value(1))
                .andExpect(jsonPath("$.data.lines[0].slug").value("manga"))
                .andExpect(jsonPath("$.data.lines[0].name").value("manga az"))
                .andExpect(jsonPath("$.data.lines[0].variantName").value(""))
                .andExpect(jsonPath("$.data.total").value("12.90"));
    }

    @Test
    void anEmptyCartCostsNothing() throws Exception {
        quote()
                .andExpect(jsonPath("$.data.lines").isEmpty())
                .andExpect(jsonPath("$.data.subtotal").value("0.00"))
                .andExpect(jsonPath("$.data.total").value("0.00"));
    }

    @Test
    void rejectsNonPositiveQuantities() throws Exception {
        for (Integer quantity : Arrays.asList(0, -1, null, 1000)) {
            mvc.perform(body(
                            post("/cart/quote"),
                            Map.of("items", List.of(new Item(UUID.randomUUID(), quantity)))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false));
        }
    }

    private Item item(String slug, int quantity) {
        UUID variantId = jdbc.queryForObject(
                "select v.id from product_variants v join products p on p.id = v.product_id where p.slug = ?",
                UUID.class,
                slug);
        return new Item(variantId, quantity);
    }

    private ResultActions quote(Item... items) throws Exception {
        return mvc.perform(body(post("/cart/quote"), Map.of("items", List.of(items))))
                .andExpect(status().isOk());
    }

    private JsonNode data(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString()).get("data");
    }
}
