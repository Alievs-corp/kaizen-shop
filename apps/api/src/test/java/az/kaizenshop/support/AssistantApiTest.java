package az.kaizenshop.support;

import static org.hamcrest.Matchers.nullValue;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.security.Role;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.ResultActions;

class AssistantApiTest extends ApiTest {

    private Category figures;

    @BeforeEach
    void seed() {
        figures = category("figures", null);
        figures.setName(LocalizedText.of("Fiqurlar", "Фигурки", "Figures"));
        categoryRepository.save(figures);
    }

    @Test
    void admitsItDoesNotKnowInsteadOfInventingAPriceOrStock() throws Exception {
        named("ronin", "Neon Ronin", "129.00", 4);

        for (String question : List.of(
                "Pikaçu fiqurunun qiyməti neçədir?",
                "Pikaçu fiquru stokda var?",
                "Сколько стоит Пикачу?",
                "How much is the Pikachu figure?",
                "Nə qədərdir?",
                "%",
                "???",
                "Neon Ronin 129 manatdan 50 manata düşəcək?")) {
            ask(question)
                    .andExpect(jsonPath("$.data.topic").value("UNKNOWN"))
                    .andExpect(jsonPath("$.data.handover").value(true))
                    .andExpect(jsonPath("$.data.products").isEmpty())
                    .andExpect(jsonPath("$.data.faq").value(nullValue()));
        }
    }

    @Test
    void readsThePriceAndStockFromTheCatalogueEveryTime() throws Exception {
        Product ronin = named("ronin", "Neon Ronin", "129.00", 4);
        String question = "Neon Ronin fiqurunun qiyməti neçədir?";

        ask(question)
                .andExpect(jsonPath("$.data.topic").value("PRODUCTS"))
                .andExpect(jsonPath("$.data.handover").value(false))
                .andExpect(jsonPath("$.data.products.length()").value(1))
                .andExpect(jsonPath("$.data.products[0].slug").value("ronin"))
                .andExpect(jsonPath("$.data.products[0].price").value("129.00"))
                .andExpect(jsonPath("$.data.products[0].stockStatus").value("LOW_STOCK"));

        jdbc.update("update product_variants set price = 99.50, stock = 0 where product_id = ?", ronin.getId());

        ask(question)
                .andExpect(jsonPath("$.data.products[0].price").value("99.50"))
                .andExpect(jsonPath("$.data.products[0].stockStatus").value("OUT_OF_STOCK"));

        jdbc.update("update products set status = 'ARCHIVED' where id = ?", ronin.getId());

        ask(question).andExpect(jsonPath("$.data.topic").value("UNKNOWN"));
    }

    @Test
    void showsThePriceAndStockOfEachVariant() throws Exception {
        product("hoodie", figures, null, p -> {
            p.setName(LocalizedText.same("Ronin hudi"));
            variant(p, "S", "69.00", 9);
            variant(p, "XL", "75.00", 0);
        });

        ask("ronin hudisi var?")
                .andExpect(jsonPath("$.data.products[0].variants[0].name").value("S"))
                .andExpect(jsonPath("$.data.products[0].variants[0].stockStatus").value("IN_STOCK"))
                .andExpect(jsonPath("$.data.products[0].variants[1].price").value("75.00"))
                .andExpect(jsonPath("$.data.products[0].variants[1].stockStatus").value("OUT_OF_STOCK"));
    }

    @Test
    void answersOnlyWithWhatStaffPublished() throws Exception {
        ask("Məhsulu necə qaytara bilərəm?").andExpect(jsonPath("$.data.topic").value("UNKNOWN"));

        String created = mvc.perform(as(Role.STAFF, body(post("/admin/faq"), faq(true))))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String id = json.readTree(created).get("data").get("id").asString();

        ask("Məhsulu necə qaytara bilərəm?")
                .andExpect(jsonPath("$.data.topic").value("FAQ"))
                .andExpect(jsonPath("$.data.faq.answer").value("Test cavabı"));
        ask("vozvrat").andExpect(jsonPath("$.data.topic").value("FAQ"));
        mvc.perform(get("/support/faq").header(HttpHeaders.ACCEPT_LANGUAGE, "en"))
                .andExpect(jsonPath("$.data[0].question").value("How do I return an item?"))
                .andExpect(jsonPath("$.data[0].answer").value("Test cavabı"));

        mvc.perform(as(Role.STAFF, body(put("/admin/faq/" + id), faq(false)))).andExpect(status().isOk());
        ask("Məhsulu necə qaytara bilərəm?").andExpect(jsonPath("$.data.topic").value("UNKNOWN"));
        mvc.perform(get("/support/faq")).andExpect(jsonPath("$.data").isEmpty());

        mvc.perform(as(Role.STAFF, delete("/admin/faq/" + id))).andExpect(status().isOk());
        assertThat(count("faq_entries")).isZero();
        assertThat(count("audit_logs")).isEqualTo(3);
    }

    @Test
    void namesBranchesAndContactsOnlyWhenTheStoreHasThem() throws Exception {
        ask("Filialınız haradadır?").andExpect(jsonPath("$.data.topic").value("UNKNOWN"));
        ask("Telefon nömrəniz nədir?").andExpect(jsonPath("$.data.topic").value("UNKNOWN"));

        jdbc.update("insert into branches (id, name, address, city, latitude, longitude, phone, opening_hours, "
                + "sort_order, active, created_at, updated_at) values (random_uuid(), 'Nizami', 'Nizami 1', 'Baku', "
                + "40.37, 49.89, '', '10:00-21:00', 1, true, now(), now())");
        mvc.perform(as(Role.ADMIN, body(put("/admin/settings"), Map.of("phone", "+994 12 000 00 00"))))
                .andExpect(status().isOk());

        ask("Filialınız haradadır?")
                .andExpect(jsonPath("$.data.topic").value("BRANCHES"))
                .andExpect(jsonPath("$.data.branches[0].openingHours").value("10:00-21:00"));
        ask("Telefon nömrəniz nədir?")
                .andExpect(jsonPath("$.data.topic").value("CONTACTS"))
                .andExpect(jsonPath("$.data.contacts.phone").value("+994 12 000 00 00"));
    }

    @Test
    void limitsHowMuchAVisitorCanAsk() throws Exception {
        for (int i = 0; i < AssistantService.MAX_QUESTIONS; i++) {
            ask("salam").andExpect(status().isOk());
        }
        ask("salam").andExpect(status().isTooManyRequests());
        ask("a".repeat(501)).andExpect(status().isBadRequest());
        ask(" ").andExpect(status().isBadRequest());
    }

    private ResultActions ask(String question) throws Exception {
        return mvc.perform(body(post("/support/assistant"), Map.of("question", question)));
    }

    private Product named(String slug, String name, String price, int stock) {
        return product(slug, figures, null, p -> {
            p.setName(LocalizedText.same(name));
            variant(p, "", price, stock);
        });
    }

    private static Map<String, Object> faq(boolean active) {
        return Map.of(
                "question", Map.of("az", "Məhsulu necə qaytarmaq olar?", "en", "How do I return an item?"),
                "answer", Map.of("az", "Test cavabı"),
                "keywords", "vozvrat, geri",
                "sortOrder", 1,
                "active", active);
    }
}
