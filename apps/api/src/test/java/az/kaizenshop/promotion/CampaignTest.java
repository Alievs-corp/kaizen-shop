package az.kaizenshop.promotion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Franchise;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.security.Role;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class CampaignTest extends PromotionTest {

    private Category figures;
    private Category scaled;
    private Franchise ronin;
    private Product statue;
    private Product manga;

    @BeforeEach
    void seed() {
        figures = category("figures", null);
        scaled = category("scaled", figures);
        ronin = franchise("ronin");
        statue = product("statue", scaled, null, p -> variant(p, "", "99.99", 10));
        manga = product("manga", category("manga-books", null), ronin, p -> variant(p, "", "10.00", 10));
    }

    @Test
    void aCampaignCoversWhatItNames() throws Exception {
        UUID category = id(create(CAMPAIGNS, campaign("10", "CATEGORY", figures.getId())));
        assertDiscounts("20.00", "0.00");
        assertThat(quote().at("/lines/0/campaign").asString()).isEqualTo("Sale 10");
        mvc.perform(as(Role.ADMIN, delete(CAMPAIGNS + "/" + category))).andExpect(status().isOk());

        create(CAMPAIGNS, campaign("10", "FRANCHISE", ronin.getId()));
        assertDiscounts("0.00", "2.00");
        create(CAMPAIGNS, campaign("50", "PRODUCT", manga.getId()));
        assertDiscounts("0.00", "10.00");
        create(CAMPAIGNS, campaign("20", "ALL"));
        assertDiscounts("40.00", "10.00");
    }

    @Test
    void campaignsWorkOnlyInTheirPeriod() throws Exception {
        UUID id = id(create(CAMPAIGNS, campaign("10", "ALL")));
        assertDiscounts("20.00", "2.00");
        shift("campaigns", "starts_at", id, 1);
        assertDiscounts("0.00", "0.00");
        shift("campaigns", "starts_at", id, -5);
        shift("campaigns", "ends_at", id, -1);
        assertDiscounts("0.00", "0.00");
        create(CAMPAIGNS, with(campaign("10", "ALL"), "active", false));
        assertDiscounts("0.00", "0.00");
    }

    @Test
    void anAmountNeverExceedsThePrice() throws Exception {
        create(CAMPAIGNS, with(campaign("15", "ALL"), "discountType", "AMOUNT"));
        assertDiscounts("30.00", "20.00");
        assertThat(quote().get("total").asString()).isEqualTo("169.98");
    }

    @Test
    void campaignsAreValidatedAndAudited() throws Exception {
        for (Map<String, Object> broken : List.of(
                campaign("101", "ALL"),
                campaign("10", "CATEGORY"),
                campaign("10", "PRODUCT", UUID.randomUUID()),
                with(campaign("10", "ALL"), "endsAt", in(-2).toString()))) {
            mvc.perform(as(Role.ADMIN, body(post(CAMPAIGNS), broken))).andExpect(status().isBadRequest());
        }
        UUID id = id(create(CAMPAIGNS, campaign("10", "PRODUCT", statue.getId(), manga.getId())));
        data(as(Role.ADMIN, body(put(CAMPAIGNS + "/" + id), campaign("15", "PRODUCT", manga.getId()))), 200);
        mvc.perform(as(Role.STAFF, get(CAMPAIGNS)))
                .andExpect(jsonPath("$.data[0].discountValue").value("15.00"))
                .andExpect(jsonPath("$.data[0].targetIds.length()").value(1));
        mvc.perform(as(Role.STAFF, body(post(CAMPAIGNS), campaign("10", "ALL")))).andExpect(status().isForbidden());
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action like 'CAMPAIGN_%'", Integer.class))
                .isEqualTo(2);
    }

    private void assertDiscounts(String ofStatue, String ofManga) throws Exception {
        JsonNode quote = quote();
        assertThat(quote.at("/lines/0/discount").asString()).isEqualTo(ofStatue);
        assertThat(quote.at("/lines/1/discount").asString()).isEqualTo(ofManga);
    }

    private JsonNode quote() throws Exception {
        List<Map<String, Object>> items = List.of(item(statue), item(manga));
        return data(body(post("/cart/quote"), Map.of("items", items)), 200);
    }

    private static Map<String, Object> item(Product product) {
        return Map.of("variantId", product.getVariants().getFirst().getId(), "quantity", 2);
    }
}
