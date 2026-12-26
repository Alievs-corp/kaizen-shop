package az.kaizenshop.catalog.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Franchise;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

class AdminProductApiTest extends ApiTest {

    @Test
    void createsAProductThatTheStoreCanSell() throws Exception {
        Category category = category("figures", null);
        Franchise franchise = franchise("ronin");
        Map<String, Object> unnamed = item(null, "", "49.9", 3);
        create(payload(category, unnamed, item(null, "XL-1", "59.90", 0)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data['variants[0].name.az']").exists());
        unnamed.put("name", Map.of("az", "L"));
        Map<String, Object> payload = payload(category, unnamed, item(null, "XL-1", "59.90", 0));
        payload.put("franchiseId", franchise.getId());
        payload.put("images", List.of("https://media.test/a.webp", "/demo/b.webp"));
        payload.put("attributes", List.of(Map.of("name", Map.of("az", "Hündürlük"), "value", Map.of("az", "20 sm"))));

        create(payload)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.slug").value("yeni-esya"))
                .andExpect(jsonPath("$.data.variants[0].sku").value("YENI-ESYA-1"))
                .andExpect(jsonPath("$.data.variants[0].price").value("49.90"))
                .andExpect(jsonPath("$.data.variants[1].sku").value("XL-1"));

        mvc.perform(get("/products/yeni-esya"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.price").value("49.90"))
                .andExpect(jsonPath("$.data.images.length()").value(2))
                .andExpect(jsonPath("$.data.attributes[0].value").value("20 sm"));
        assertThat(count("audit_logs")).isEqualTo(1);
    }

    @Test
    void updatesReorderReplaceAndRemoveVariants() throws Exception {
        Category category = category("apparel", null);
        JsonNode created = data(create(payload(category, item(null, "S", "10.00", 1), item(null, "M", "12.00", 2))));
        String id = created.get("id").asString();
        String medium = created.get("variants").get(1).get("id").asString();

        Map<String, Object> restocked = item(medium, "M", "15.00", 7);
        restocked.put("previousStock", 2);
        update(id, payload(category, restocked, item(null, "S", "9.00", 4)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.variants.length()").value(2))
                .andExpect(jsonPath("$.data.variants[0].id").value(medium))
                .andExpect(jsonPath("$.data.variants[0].stock").value(7))
                .andExpect(jsonPath("$.data.variants[1].sku").value("S"));

        mvc.perform(as(Role.STAFF, get("/admin/products/" + id)))
                .andExpect(jsonPath("$.data.variants[0].sku").value("M"))
                .andExpect(jsonPath("$.data.variants[1].price").value("9.00"));
        assertThat(count("product_variants")).isEqualTo(2);
        assertThat(jdbc.queryForObject("select price from products", String.class)).isEqualTo("9.00");
    }

    @Test
    void pointsAtTheFieldThatIsWrong() throws Exception {
        Category category = category("figures", null);
        product("other", category, null, p -> variant(p, "", "5.00", 1));

        create(payload(category, item(null, "A", "5.00", 1), item(null, "other-one", "5.00", 1)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data['variants[1].sku']").exists());
        create(payload(category, item(null, "A", "5.00", 1), item(null, "A", "5.00", 1)))
                .andExpect(jsonPath("$.data['variants[1].sku']").exists());
        Map<String, Object> cheap = item(null, "A", "5.00", 1);
        cheap.put("compareAtPrice", "5.00");
        create(payload(category, cheap)).andExpect(jsonPath("$.data['variants[0].compareAtPrice']").exists());
        create(payload(category, item(null, "A", "0", -1)))
                .andExpect(jsonPath("$.data['variants[0].price']").exists())
                .andExpect(jsonPath("$.data['variants[0].stock']").exists());
        create(payload(category, item(null, "A", "1.999", 1)))
                .andExpect(jsonPath("$.data['variants[0].price']").exists());
        create(payload(category)).andExpect(jsonPath("$.data.variants").exists());
        Map<String, Object> unsafe = payload(category, item(null, "A", "5.00", 1));
        unsafe.put("images", List.of("javascript:alert(1)"));
        create(unsafe).andExpect(status().isBadRequest());
        Map<String, Object> lost = payload(category, item(null, "A", "5.00", 1));
        lost.put("categoryId", UUID.randomUUID());
        create(lost).andExpect(jsonPath("$.data.categoryId").exists());

        assertThat(count("products")).isEqualTo(1);
    }

    @Test
    void refusesAVariantOfAnotherProductAndATakenSlug() throws Exception {
        Category category = category("figures", null);
        Product other = product("other", category, null, p -> variant(p, "", "5.00", 1));
        String id = data(create(payload(category, item(null, "A", "5.00", 1)))).get("id").asString();
        String foreign = other.getVariants().getFirst().getId().toString();

        update(id, payload(category, item(foreign, "B", "1.00", 1)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data['variants[0].id']").exists());
        Map<String, Object> taken = payload(category, item(null, "A", "5.00", 1));
        taken.put("slug", "other");
        update(id, taken).andExpect(status().isConflict());
    }

    @Test
    void savingAnOldFormDoesNotBringSoldStockBack() throws Exception {
        Category category = category("figures", null);
        JsonNode saved = data(create(payload(category, item(null, "A", "5.00", 3))));
        String id = saved.get("id").asString();
        String variant = saved.at("/variants/0/id").asString();
        jdbc.update("update product_variants set stock = 1");

        Map<String, Object> untouched = item(variant, "A", "6.00", 3);
        untouched.put("previousStock", 3);
        update(id, payload(category, untouched))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.variants[0].stock").value(1))
                .andExpect(jsonPath("$.data.variants[0].price").value("6.00"));

        Map<String, Object> stale = item(variant, "A", "6.00", 10);
        stale.put("previousStock", 3);
        update(id, payload(category, stale))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data['variants[0].stock']").exists());
        update(id, payload(category, item(variant, "A", "6.00", 10))).andExpect(status().isBadRequest());

        stale.put("previousStock", 1);
        update(id, payload(category, stale))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.variants[0].stock").value(10));
    }

    @Test
    void archivingRemovesTheProductFromTheStore() throws Exception {
        Category category = category("figures", null);
        Product product = product("item", category, null, p -> variant(p, "", "5.00", 1));

        changeStatus(product, "ARCHIVED").andExpect(status().isOk());
        mvc.perform(get("/products/item")).andExpect(status().isNotFound());
        changeStatus(product, "ACTIVE").andExpect(status().isOk());
        mvc.perform(get("/products/item")).andExpect(status().isOk());

        jdbc.update("update product_variants set active = false");
        changeStatus(product, "ACTIVE")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.status").exists());
        assertThat(count("audit_logs")).isEqualTo(2);
    }

    @Test
    void sortsByEveryColumn() throws Exception {
        Category figures = category("figures", null);
        Category apparel = category("apparel", null);
        product("beta", figures, franchise("ronin"), p -> variant(p, "", "10.00", 9));
        product("alfa", apparel, null, p -> {
            variant(p, "S", "30.00", 2);
            variant(p, "M", "30.00", 3);
        });
        product("çay", figures, franchise("akira"), p -> {
            p.setStatus(ProductStatus.DRAFT);
            variant(p, "", "20.00", 0);
        });

        sorted("name_asc", "alfa", "beta", "çay");
        sorted("name_desc", "çay", "beta", "alfa");
        sorted("price_asc", "beta", "çay", "alfa");
        sorted("stock_desc", "beta", "alfa", "çay");
        sorted("stock_asc", "çay", "alfa", "beta");
        sorted("franchise_asc", "alfa", "çay", "beta");
        mvc.perform(as(Role.STAFF, get("/admin/products").param("sort", "category_asc")))
                .andExpect(jsonPath("$.data.content[0].slug").value("alfa"));
        mvc.perform(as(Role.STAFF, get("/admin/products").param("sort", "status_desc")))
                .andExpect(jsonPath("$.data.content[0].slug").value("çay"));
        for (String sort : List.of("updated_desc", "drop table_asc", "price", "")) {
            mvc.perform(as(Role.STAFF, get("/admin/products").param("sort", sort)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.totalElements").value(3));
        }
    }

    @Test
    void sortingWorksTogetherWithSearchAndPaging() throws Exception {
        Category figures = category("figures", null);
        for (int i = 1; i <= 3; i++) {
            int stock = i;
            product("item-" + i, figures, franchise("f" + i), p -> variant(p, "", "10.00", stock));
        }

        mvc.perform(as(Role.STAFF, get("/admin/products")
                        .param("q", "item")
                        .param("sort", "stock_desc")
                        .param("size", "2")
                        .param("page", "1")))
                .andExpect(jsonPath("$.data.totalElements").value(3))
                .andExpect(jsonPath("$.data.content.length()").value(1))
                .andExpect(jsonPath("$.data.content[0].slug").value("item-1"));
    }

    @Test
    void bulkPercentagesRoundEachPriceToTheQepik() throws Exception {
        Category category = category("figures", null);
        Product first = product("first", category, null, p -> {
            variant(p, "S", "9.99", 1);
            variant(p, "M", "0.05", 2).setCompareAtPrice(new BigDecimal("0.06"));
        });
        Product second = product("second", category, null, p -> variant(p, "", "100.00", 3));

        bulk(List.of(first, second), Map.of("price", Map.of("mode", "INCREASE_PERCENT", "value", "15")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.productCount").value(2))
                .andExpect(jsonPath("$.data.variantCount").value(3));

        assertThat(price("first-S")).isEqualTo("11.49");
        assertThat(price("first-M")).isEqualTo("0.06");
        assertThat(price("second-one")).isEqualTo("115.00");
        assertThat(jdbc.queryForObject(
                        "select count(*) from product_variants where compare_at_price is not null", Long.class))
                .isZero();
        assertThat(jdbc.queryForObject("select price from products where slug = 'second'", String.class))
                .isEqualTo("115.00");
        assertThat(count("audit_logs")).isEqualTo(2);
    }

    @Test
    void bulkStockIsAllOrNothing() throws Exception {
        Category category = category("figures", null);
        Product plenty = product("plenty", category, null, p -> variant(p, "", "5.00", 10));
        Product scarce = product("scarce", category, null, p -> variant(p, "", "5.00", 2));

        bulk(List.of(plenty, scarce), Map.of("stock", Map.of("mode", "ADD", "value", -3)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data['stock.value']").value(Matchers.containsString("scarce-one")));
        assertThat(stock("plenty-one")).isEqualTo(10);

        bulk(List.of(plenty, scarce), Map.of("stock", Map.of("mode", "ADD", "value", 5))).andExpect(status().isOk());
        assertThat(stock("plenty-one")).isEqualTo(15);
        assertThat(stock("scarce-one")).isEqualTo(7);
        bulk(List.of(plenty), Map.of("stock", Map.of("mode", "SET", "value", 0))).andExpect(status().isOk());
        assertThat(stock("plenty-one")).isZero();
    }

    @Test
    void bulkRejectsEmptyChangesAndUnknownProducts() throws Exception {
        Product product = product("item", category("figures", null), null, p -> variant(p, "", "5.00", 1));

        bulk(List.of(product), Map.of()).andExpect(status().isBadRequest());
        bulk(List.of(product), Map.of("price", Map.of("mode", "DECREASE_PERCENT", "value", "100")))
                .andExpect(status().isBadRequest());
        bulk(List.of(product), Map.of("stock", Map.of("mode", "SET", "value", -1))).andExpect(status().isBadRequest());
        mvc.perform(as(Role.STAFF, body(post("/admin/products/bulk"), Map.of(
                        "productIds", List.of(product.getId(), UUID.randomUUID()),
                        "price", Map.of("mode", "SET", "value", "1.00")))))
                .andExpect(status().isNotFound());
        assertThat(price("item-one")).isEqualTo("5.00");
        assertThat(count("audit_logs")).isZero();
    }

    private void sorted(String sort, String... slugs) throws Exception {
        mvc.perform(as(Role.STAFF, get("/admin/products").param("sort", sort)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].slug").value(Matchers.contains(slugs)));
    }

    private String price(String sku) {
        return jdbc.queryForObject("select price from product_variants where sku = ?", String.class, sku);
    }

    private int stock(String sku) {
        return jdbc.queryForObject("select stock from product_variants where sku = ?", Integer.class, sku);
    }

    private JsonNode data(ResultActions actions) throws Exception {
        return json.readTree(actions.andReturn().getResponse().getContentAsString()).get("data");
    }

    private ResultActions create(Map<String, Object> payload) throws Exception {
        return mvc.perform(as(Role.STAFF, body(post("/admin/products"), payload)));
    }

    private ResultActions update(String id, Map<String, Object> payload) throws Exception {
        return mvc.perform(as(Role.STAFF, body(put("/admin/products/" + id), payload)));
    }

    private ResultActions changeStatus(Product product, String status) throws Exception {
        return mvc.perform(as(Role.STAFF, body(
                patch("/admin/products/" + product.getId() + "/status"), Map.of("status", status))));
    }

    private ResultActions bulk(List<Product> products, Map<String, Object> changes) throws Exception {
        Map<String, Object> payload = new HashMap<>(changes);
        payload.put("productIds", products.stream().map(Product::getId).toList());
        return mvc.perform(as(Role.STAFF, body(post("/admin/products/bulk"), payload)));
    }

    @SafeVarargs
    private static Map<String, Object> payload(Category category, Map<String, Object>... variants) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("name", Map.of("az", "Yeni Əşya"));
        payload.put("categoryId", category.getId());
        payload.put("status", "ACTIVE");
        payload.put("isNew", true);
        payload.put("variants", new ArrayList<>(List.of(variants)));
        return payload;
    }

    private static Map<String, Object> item(String id, String sku, String price, int stock) {
        Map<String, Object> variant = new HashMap<>();
        variant.put("id", id);
        variant.put("sku", sku);
        variant.put("name", Map.of("az", sku));
        variant.put("price", price);
        variant.put("stock", stock);
        return variant;
    }
}
