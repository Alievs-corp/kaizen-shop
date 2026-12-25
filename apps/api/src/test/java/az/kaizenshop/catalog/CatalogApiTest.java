package az.kaizenshop.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import az.kaizenshop.support.ApiTest;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class CatalogApiTest extends ApiTest {

    private Category figures;
    private Category apparel;

    @BeforeEach
    void seed() {
        figures = category("figures", null);
        Category scaleFigures = category("scale-figures", figures);
        apparel = category("apparel", null);
        Franchise ronin = franchise("ronin");
        Franchise blade = franchise("blade");

        Product statue = product("ronin-statue", figures, ronin, p -> {
            p.setPopularity(50);
            variant(p, "", "89.00", 14);
        });
        createdAt(statue, "2026-01-01T00:00:00Z");

        Product mini = product("blade-mini", scaleFigures, blade, p -> {
            p.setPopularity(90);
            p.setNewArrival(true);
            variant(p, "", "25.50", 3);
        });
        createdAt(mini, "2026-01-02T00:00:00Z");

        Product hoodie = product("ronin-hoodie", apparel, ronin, p -> {
            p.setPopularity(70);
            variant(p, "S", "69.00", 0).setCompareAtPrice(Money.of("79.00"));
            variant(p, "M", "69.00", 8).setCompareAtPrice(Money.of("79.00"));
        });
        createdAt(hoodie, "2026-01-03T00:00:00Z");

        Product tee = product("blade-tee", apparel, blade, p -> {
            p.setPopularity(10);
            variant(p, "", "29.00", 0);
        });
        createdAt(tee, "2026-01-04T00:00:00Z");

        product("hidden-draft", figures, ronin, p -> {
            p.setStatus(ProductStatus.DRAFT);
            variant(p, "", "1.00", 5);
        });
        product("hidden-archive", figures, ronin, p -> {
            p.setStatus(ProductStatus.ARCHIVED);
            variant(p, "", "2.00", 5);
        });
    }

    @Test
    void listsOnlyActiveProductsNewestFirst() throws Exception {
        assertThat(slugs("/products")).containsExactly("blade-tee", "ronin-hoodie", "blade-mini", "ronin-statue");
    }

    @Test
    void sortsByPopularityAndPrice() throws Exception {
        assertThat(slugs("/products?sort=popular"))
                .containsExactly("blade-mini", "ronin-hoodie", "ronin-statue", "blade-tee");
        assertThat(slugs("/products?sort=price_asc"))
                .containsExactly("blade-mini", "blade-tee", "ronin-hoodie", "ronin-statue");
        assertThat(slugs("/products?sort=price_desc"))
                .containsExactly("ronin-statue", "ronin-hoodie", "blade-tee", "blade-mini");
    }

    @Test
    void filtersByCategoryIncludingItsChildrenAndByFranchise() throws Exception {
        assertThat(slugs("/products?category=figures")).containsExactly("blade-mini", "ronin-statue");
        assertThat(slugs("/products?category=scale-figures")).containsExactly("blade-mini");
        assertThat(slugs("/products?franchise=ronin")).containsExactly("ronin-hoodie", "ronin-statue");
        assertThat(slugs("/products?category=apparel&franchise=blade")).containsExactly("blade-tee");
        assertThat(slugs("/products?category=missing")).isEmpty();
        assertThat(slugs("/products?franchise=missing")).isEmpty();
    }

    @Test
    void filtersByPriceStockAndNovelty() throws Exception {
        assertThat(slugs("/products?minPrice=25.50&maxPrice=69"))
                .containsExactly("blade-tee", "ronin-hoodie", "blade-mini");
        assertThat(slugs("/products?inStock=true"))
                .containsExactly("ronin-hoodie", "blade-mini", "ronin-statue");
        assertThat(slugs("/products?isNew=true")).containsExactly("blade-mini");
        assertThat(slugs("/products?isNew=false&inStock=false")).hasSize(4);
    }

    @Test
    void searchesNamesInEveryLanguageFranchisesAndSkus() throws Exception {
        assertThat(slugs("/products?q=STATUE")).containsExactly("ronin-statue");
        assertThat(slugs("/products?q=hoodie ru")).containsExactly("ronin-hoodie");
        assertThat(slugs("/products?q=blade en")).containsExactly("blade-tee", "blade-mini");
        assertThat(slugs("/products?q=ronin-hoodie-M")).containsExactly("ronin-hoodie");
        assertThat(slugs("/products?q=%")).isEmpty();
        assertThat(slugs("/products?q=nothing-here")).isEmpty();
    }

    @Test
    void searchIgnoresAzerbaijaniLettersAndTheirCapitals() throws Exception {
        product("sword", figures, null, p -> {
            p.setName(LocalizedText.of("Ay Qılıncı şəkli", "", ""));
            variant(p, "", "5.00", 1);
        });

        assertThat(slugs("/products?q=qilinc")).containsExactly("sword");
        assertThat(slugs("/products?q=QILINC")).containsExactly("sword");
        assertThat(slugs("/products?q=qılınc")).containsExactly("sword");
        assertThat(slugs("/products?q=sekli")).containsExactly("sword");
    }

    @Test
    void paginatesAndRejectsMalformedNumbers() throws Exception {
        mvc.perform(get("/products?page=1&size=3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content.length()").value(1))
                .andExpect(jsonPath("$.data.page").value(1))
                .andExpect(jsonPath("$.data.size").value(3))
                .andExpect(jsonPath("$.data.totalElements").value(4))
                .andExpect(jsonPath("$.data.totalPages").value(2));
        mvc.perform(get("/products?size=1000")).andExpect(jsonPath("$.data.size").value(100));
        mvc.perform(get("/products?minPrice=abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
        mvc.perform(get("/products?page=x")).andExpect(status().isBadRequest());
    }

    @Test
    void summaryCarriesTheDefaultVariantAndMoneyAsStrings() throws Exception {
        JsonNode hoodie = read("/products?q=ronin-hoodie", "az").get("content").get(0);
        UUID inStockMedium = jdbc.queryForObject(
                "select id from product_variants where sku = 'ronin-hoodie-M'", UUID.class);

        assertThat(hoodie.get("price").isString()).isTrue();
        assertThat(hoodie.get("price").asString()).isEqualTo("69.00");
        assertThat(hoodie.get("compareAtPrice").asString()).isEqualTo("79.00");
        assertThat(hoodie.get("defaultVariantId").asString()).isEqualTo(String.valueOf(inStockMedium));
        assertThat(hoodie.get("stockStatus").asString()).isEqualTo("IN_STOCK");
        assertThat(hoodie.get("isNew").asBoolean()).isFalse();
        assertThat(hoodie.get("rating").isNumber()).isTrue();
        assertThat(hoodie.get("category").get("slug").asString()).isEqualTo("apparel");
        assertThat(hoodie.get("franchise").get("slug").asString()).isEqualTo("ronin");
    }

    @Test
    void detailListsVariantsWithTheirStockStatus() throws Exception {
        mvc.perform(get("/products/ronin-hoodie"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.description").value("Təsvir"))
                .andExpect(jsonPath("$.data.variants.length()").value(2))
                .andExpect(jsonPath("$.data.variants[0].name").value("S"))
                .andExpect(jsonPath("$.data.variants[0].stock").value(0))
                .andExpect(jsonPath("$.data.variants[0].stockStatus").value("OUT_OF_STOCK"))
                .andExpect(jsonPath("$.data.variants[1].stockStatus").value("IN_STOCK"))
                .andExpect(jsonPath("$.data.variants[1].price").value("69.00"))
                .andExpect(jsonPath("$.data.images").isArray())
                .andExpect(jsonPath("$.data.attributes").isArray());
        mvc.perform(get("/products/blade-mini")).andExpect(jsonPath("$.data.stockStatus").value("LOW_STOCK"));
        mvc.perform(get("/products/blade-tee")).andExpect(jsonPath("$.data.stockStatus").value("OUT_OF_STOCK"));
        mvc.perform(get("/products/hidden-draft"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void choosesOneLanguageFromAcceptLanguageWithAzerbaijaniFallback() throws Exception {
        assertThat(read("/products/blade-tee", "ru-RU,ru;q=0.9").get("name").asString()).isEqualTo("blade-tee ru");
        assertThat(read("/products/blade-tee", "en").get("description").asString()).isEqualTo("Description");
        assertThat(read("/products/blade-tee", "de").get("name").asString()).isEqualTo("blade-tee az");

        Franchise untranslated = franchiseRepository.findBySlug("blade").orElseThrow();
        untranslated.setName(LocalizedText.of("Yalnız az", "", ""));
        franchiseRepository.save(untranslated);

        assertThat(read("/products/blade-tee", "en").get("franchise").get("name").asString()).isEqualTo("Yalnız az");
    }

    @Test
    void similarProductsPreferTheSameFranchiseAndCategory() throws Exception {
        product("ronin-bust", figures, franchiseRepository.findBySlug("ronin").orElseThrow(), p -> {
            p.setPopularity(1);
            variant(p, "", "40.00", 5);
        });

        mvc.perform(get("/products/ronin-statue/similar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].slug").value("ronin-bust"))
                .andExpect(jsonPath("$.data[1].slug").value("ronin-hoodie"));
        mvc.perform(get("/products/ronin-statue/similar?limit=1")).andExpect(jsonPath("$.data.length()").value(1));
        mvc.perform(get("/products/missing/similar")).andExpect(status().isNotFound());
    }

    @Test
    void categoriesAndFranchisesCountActiveProductsAndHideInactiveCategories() throws Exception {
        JsonNode categories = read("/categories", "en");
        assertThat(categories.size()).isEqualTo(3);
        for (JsonNode category : categories) {
            if (category.get("slug").asString().equals("figures")) {
                assertThat(category.get("productCount").asLong()).isEqualTo(2);
                assertThat(category.get("name").asString()).isEqualTo("figures en");
                assertThat(category.get("parentId").isNull()).isTrue();
            }
        }
        JsonNode franchises = read("/franchises", "az");
        assertThat(franchises.get(0).get("slug").asString()).isEqualTo("blade");
        assertThat(franchises.get(0).get("productCount").asLong()).isEqualTo(2);

        jdbc.update("update categories set active = false where id = ?", figures.getId());

        assertThat(read("/categories", "az").size()).isEqualTo(1);
        assertThat(slugs("/products?category=scale-figures")).isEmpty();
        assertThat(slugs("/products?category=apparel")).hasSize(2);
        assertThat(apparel.isActive()).isTrue();
    }

    @Test
    void settingsAndBranchesAreEmptyWhenNothingIsConfigured() throws Exception {
        mvc.perform(get("/settings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.phone").value(""))
                .andExpect(jsonPath("$.data.instagramUrl").value(""));
        mvc.perform(get("/branches")).andExpect(status().isOk()).andExpect(jsonPath("$.data").isEmpty());
    }

    @Test
    void suggestsProductsCategoriesAndUniversesByName() throws Exception {
        JsonNode ronin = read("/search/suggestions?q=RON", "az");
        assertThat(suggested(ronin, "products")).containsExactly("ronin-hoodie", "ronin-statue");
        assertThat(suggested(ronin, "franchises")).containsExactly("ronin");
        assertThat(suggested(read("/search/suggestions?q=figures ru", "az"), "categories"))
                .containsExactly("figures", "scale-figures");
        assertThat(suggested(read("/search/suggestions?q=draft", "az"), "products")).isEmpty();
    }

    @Test
    void suggestsNamesThatStartWithTheTextFirst() throws Exception {
        product("mega-ronin", figures, null, p -> {
            p.setPopularity(100);
            variant(p, "", "5.00", 1);
        });
        assertThat(suggested(read("/search/suggestions?q=ronin", "az"), "products"))
                .containsExactly("ronin-hoodie", "ronin-statue", "mega-ronin");
    }

    @Test
    void suggestionsIgnoreAzerbaijaniLettersAndShortOrWildcardText() throws Exception {
        product("sword", figures, null, p -> {
            p.setName(LocalizedText.of("Ay Qılıncı Şəkli", "", ""));
            variant(p, "", "10.00", 1);
        });
        for (String text : List.of("qilinc", "QILINC", "qılınc", "sekli ay", "ŞƏKLİ")) {
            assertThat(suggested(read("/search/suggestions?q=" + text, "az"), "products")).containsExactly("sword");
        }
        for (String text : List.of("", " ", "q", "%%", "__")) {
            assertThat(suggested(read("/search/suggestions?q=" + text, "az"), "products")).isEmpty();
        }
    }

    @Test
    void listsActiveProductsByIds() throws Exception {
        UUID mini = productRepository.findBySlug("blade-mini").orElseThrow().getId();
        UUID draft = productRepository.findBySlug("hidden-draft").orElseThrow().getId();
        assertThat(slugs("/products?ids=" + mini + "," + draft + "," + UUID.randomUUID())).containsExactly("blade-mini");
        assertThat(slugs("/products?ids=")).isEmpty();
        String tooMany = String.join(",", Collections.nCopies(101, mini.toString()));
        mvc.perform(get("/products?ids=" + tooMany)).andExpect(status().isBadRequest());
        mvc.perform(get("/products?ids=nope")).andExpect(status().isBadRequest());
    }

    private static List<String> suggested(JsonNode suggestions, String group) {
        List<String> slugs = new ArrayList<>();
        suggestions.get(group).forEach(node -> slugs.add(node.get("slug").asString()));
        return slugs;
    }

    private List<String> slugs(String url) throws Exception {
        List<String> slugs = new ArrayList<>();
        read(url, "az").get("content").forEach(node -> slugs.add(node.get("slug").asString()));
        return slugs;
    }

    private JsonNode read(String url, String language) throws Exception {
        String body = mvc.perform(get(url).header("Accept-Language", language))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString(StandardCharsets.UTF_8);
        return json.readTree(body).get("data");
    }
}
