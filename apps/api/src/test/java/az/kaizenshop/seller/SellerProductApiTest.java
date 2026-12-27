package az.kaizenshop.seller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.security.Role;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class SellerProductApiTest extends SellerTest {

    private Category figures;
    private Shop ronin;
    private Shop akira;

    @BeforeEach
    void open() throws Exception {
        figures = category("figures", null);
        ronin = shop("Ronin", 1);
        akira = shop("Akira", 2);
    }

    @Test
    void aNewProductIsADraftOfTheSeller() throws Exception {
        Map<String, Object> content = content(figures, "Yeni Əşya", option(null, "", "49.9", 3));
        content.put("sellerId", akira.id());
        content.put("slug", "chosen");
        content.put("status", "ACTIVE");
        content.put("isNew", true);

        JsonNode created = data(by(ronin, body(post(PRODUCTS), content)), 201);

        assertThat(created.propertyNames())
                .containsExactlyInAnyOrder(
                        "id", "slug", "name", "description", "categoryId", "franchiseId", "status", "isNew",
                        "images", "attributes", "variants", "updatedAt");
        assertThat(created.get("status").asString()).isEqualTo("DRAFT");
        assertThat(created.get("isNew").asBoolean()).isFalse();
        assertThat(created.get("slug").asString()).isEqualTo("yeni-esya");
        assertThat(created.at("/variants/0/price").asString()).isEqualTo("49.90");
        assertThat(sellerOf("products", id(created))).isEqualTo(ronin.id().toString());
        data(get("/products/yeni-esya"), 404);

        data(
                as(
                        Role.STAFF,
                        body(patch("/admin/products/" + id(created) + "/status"), Map.of("status", "ACTIVE"))),
                200);
        data(get("/products/yeni-esya"), 200);
    }

    @Test
    void editingChangesContentPriceAndStockOnly() throws Exception {
        Product katana = stocked(ronin, "katana", figures, 3);
        jdbc.update("update products set is_new = true where id = ?", katana.getId());
        Map<String, Object> variant = option(variantOf(katana), "K-1", "12.50", 8);
        variant.put("previousStock", 3);
        Map<String, Object> content = content(figures, "Yeni ad", variant);
        content.put("sellerId", akira.id());
        content.put("slug", "stolen");
        content.put("status", "ARCHIVED");
        content.put("isNew", false);

        JsonNode after = data(by(ronin, body(put(path(katana)), content)), 200);

        assertThat(after.at("/name/az").asString()).isEqualTo("Yeni ad");
        assertThat(after.at("/variants/0/price").asString()).isEqualTo("12.50");
        assertThat(after.at("/variants/0/stock").asInt()).isEqualTo(8);
        assertThat(after.get("slug").asString()).isEqualTo("katana");
        assertThat(after.get("status").asString()).isEqualTo("ACTIVE");
        assertThat(after.get("isNew").asBoolean()).isTrue();
        assertThat(sellerOf("products", katana.getId())).isEqualTo(ronin.id().toString());
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action = 'PRODUCT_UPDATE' and actor_id = ?",
                        Long.class,
                        ronin.owner()))
                .isEqualTo(1);
    }

    @Test
    void theCatalogueRulesApplyToSellers() throws Exception {
        stocked(akira, "other", figures, 1);

        invalid(content(figures, "A", option(null, "other-one", "5.00", 1)), "variants[0].sku");
        invalid(content(figures, "A", option(null, "A", "0", -1)), "variants[0].price", "variants[0].stock");
        invalid(
                content(figures, "A", option(null, "A", "5.00", 1), option(null, "B", "5.00", 1)),
                "variants[0].name.az");
        invalid(Map.of(), "name", "categoryId", "variants");
        Map<String, Object> unsafe = content(figures, "A", option(null, "A", "5.00", 1));
        unsafe.put("images", List.of("javascript:alert(1)"));
        data(by(ronin, body(post(PRODUCTS), unsafe)), 400);
        assertThat(count("products")).isEqualTo(1);
    }

    @Test
    void savingAnOldFormDoesNotBringSoldStockBack() throws Exception {
        Product katana = stocked(ronin, "katana", figures, 3);
        jdbc.update("update product_variants set stock = 1");
        Map<String, Object> stale = option(variantOf(katana), "K-1", "10.00", 9);
        stale.put("previousStock", 3);

        mvc.perform(by(ronin, body(put(path(katana)), content(figures, "Katana", stale))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data['variants[0].stock']").exists());
        assertThat(stock(variantOf(katana))).isEqualTo(1);
    }

    @Test
    void anotherSellersProductDoesNotExist() throws Exception {
        Product foreign = stocked(akira, "foreign", figures, 3);
        Product own = product("own", figures, null, p -> variant(p, "", "5.00", 2));
        Map<String, Object> content = content(figures, "Oğurlanmış", option(null, "X", "1.00", 1));

        for (UUID id : List.of(foreign.getId(), own.getId(), UUID.randomUUID())) {
            data(by(ronin, get(PRODUCTS + "/" + id)), 404);
            data(by(ronin, body(put(PRODUCTS + "/" + id), content)), 404);
            data(by(ronin, body(patch(PRODUCTS + "/" + id + "/stock"), restock(variantOf(foreign), 99))), 404);
        }

        assertThat(jdbc.queryForObject("select name_az from products where slug = 'foreign'", String.class))
                .isEqualTo("foreign az");
        assertThat(stock(variantOf(foreign))).isEqualTo(3);
        assertThat(stock(variantOf(own))).isEqualTo(2);
        assertThat(count("product_variants")).isEqualTo(2);
    }

    @Test
    void anotherSellersVariantCannotBeReachedThroughAnOwnProduct() throws Exception {
        Product katana = stocked(ronin, "katana", figures, 3);
        Product second = stocked(ronin, "second", figures, 4);
        Product foreign = stocked(akira, "foreign", figures, 5);

        for (UUID variant : List.of(variantOf(foreign), variantOf(second), UUID.randomUUID())) {
            data(by(ronin, body(patch(path(katana) + "/stock"), restock(variant, 99))), 404);
            data(
                    by(
                            ronin,
                            body(
                                    patch(path(katana) + "/stock"),
                                    Map.of("variants", List.of(
                                            Map.of("id", variantOf(katana), "stock", 50),
                                            Map.of("id", variant, "stock", 99))))),
                    404);
            mvc.perform(by(
                            ronin,
                            body(put(path(katana)), content(figures, "Katana", option(variant, "K-1", "1.00", 99)))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.data['variants[0].id']").exists());
        }

        assertThat(stock(variantOf(katana))).isEqualTo(3);
        assertThat(stock(variantOf(second))).isEqualTo(4);
        assertThat(stock(variantOf(foreign))).isEqualTo(5);
    }

    @Test
    void setsTheStockOfTheNamedVariants() throws Exception {
        Product shirt = product("shirt", figures, null, p -> {
            p.setSellerId(ronin.id());
            variant(p, "S", "10.00", 1);
            variant(p, "M", "10.00", 2);
        });
        UUID small = shirt.getVariants().get(0).getId();
        UUID medium = shirt.getVariants().get(1).getId();

        JsonNode after = data(by(ronin, body(patch(path(shirt) + "/stock"), restock(small, 7))), 200);

        assertThat(after.at("/variants/0/stock").asInt()).isEqualTo(7);
        assertThat(after.at("/variants/1/stock").asInt()).isEqualTo(2);
        assertThat(stock(small)).isEqualTo(7);
        assertThat(stock(medium)).isEqualTo(2);
        assertThat(jdbc.queryForObject("select count(*) from audit_logs where action = 'PRODUCT_STOCK'", Long.class))
                .isEqualTo(1);

        for (Object variants : List.of(
                List.of(),
                List.of(Map.of("id", small, "stock", -1)),
                List.of(Map.of("id", small, "stock", 1_000_001)),
                List.of(Map.of("stock", 1)),
                List.of(Map.of("id", small, "stock", 1), Map.of("id", small, "stock", 2)))) {
            data(by(ronin, body(patch(path(shirt) + "/stock"), Map.of("variants", variants))), 400);
        }
        assertThat(stock(small)).isEqualTo(7);
    }

    @Test
    void stockThatWasSoldMeanwhileIsNotOverwritten() throws Exception {
        Product katana = stocked(ronin, "katana", figures, 3);
        UUID variant = variantOf(katana);
        jdbc.update("update product_variants set stock = 1");

        mvc.perform(by(ronin, body(patch(path(katana) + "/stock"), Map.of("variants", List.of(
                        Map.of("id", variant, "stock", 9, "previousStock", 3))))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data['variants[0].stock']").value("Stock has changed meanwhile"));
        assertThat(stock(variant)).isEqualTo(1);

        data(by(ronin, body(patch(path(katana) + "/stock"), Map.of("variants", List.of(
                Map.of("id", variant, "stock", 9, "previousStock", 1))))), 200);
        assertThat(stock(variant)).isEqualTo(9);
    }

    @Test
    void uploadsAnImageForAProduct() throws Exception {
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(40, 40, BufferedImage.TYPE_INT_RGB), "png", png);

        mvc.perform(multipart(IMAGES)
                        .file(new MockMultipartFile("file", png.toByteArray()))
                        .header(HttpHeaders.AUTHORIZATION, ronin.token()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.url").exists());
        assertThat(mediaStorage.files()).isNotEmpty();
    }

    @Test
    void listsOnlyOwnProducts() throws Exception {
        stocked(akira, "foreign", figures, 1);
        product("own", figures, null, p -> variant(p, "", "5.00", 1));
        stocked(ronin, "katana", figures, 20);
        product("mask", figures, null, p -> {
            p.setSellerId(ronin.id());
            p.setStatus(ProductStatus.DRAFT);
            p.getImages().add("/demo/mask.webp");
            variant(p, "", "7.00", 5);
        });
        stocked(ronin, "scroll", figures, 0);

        listed(get(PRODUCTS).param("sort", "name_asc"), "katana", "mask", "scroll");
        listed(get(PRODUCTS).param("sort", "stock_desc"), "katana", "mask", "scroll");
        listed(get(PRODUCTS).param("sort", "price_asc").param("size", "1"), "mask");
        listed(get(PRODUCTS).param("q", "MASK"), "mask");
        listed(get(PRODUCTS).param("q", "foreign"));
        listed(get(PRODUCTS).param("status", "DRAFT"), "mask");
        listed(get(PRODUCTS).param("stock", "IN_STOCK"), "katana");
        listed(get(PRODUCTS).param("stock", "LOW_STOCK"), "mask");
        listed(get(PRODUCTS).param("stock", "OUT_OF_STOCK"), "scroll");
        listed(get(PRODUCTS).param("sellerId", akira.id().toString()).param("sort", "name_asc"),
                "katana", "mask", "scroll");
        JsonNode row = data(by(ronin, get(PRODUCTS).param("q", "mask")), 200).at("/content/0");
        assertThat(row.propertyNames())
                .containsExactlyInAnyOrder("id", "name", "slug", "status", "price", "stock", "image", "updatedAt");
        assertThat(row.get("price").asString()).isEqualTo("7.00");
        assertThat(row.get("stock").asInt()).isEqualTo(5);
        assertThat(row.get("image").asString()).isEqualTo("/demo/mask.webp");
    }

    private void listed(MockHttpServletRequestBuilder request, String... slugs) throws Exception {
        var answer = mvc.perform(by(ronin, request)).andExpect(status().isOk());
        var listed = jsonPath("$.data.content[*].slug");
        if (slugs.length == 0) {
            answer.andExpect(listed.value(Matchers.empty()));
        } else {
            answer.andExpect(listed.value(Matchers.contains(slugs)));
        }
    }

    private void invalid(Map<String, Object> content, String... fields) throws Exception {
        var answer = mvc.perform(by(ronin, body(post(PRODUCTS), content))).andExpect(status().isBadRequest());
        for (String field : fields) {
            answer.andExpect(jsonPath("$.data['" + field + "']").exists());
        }
    }

    private static String path(Product product) {
        return PRODUCTS + "/" + product.getId();
    }

    private static Map<String, Object> restock(UUID variant, int stock) {
        return Map.of("variants", List.of(Map.of("id", variant, "stock", stock)));
    }
}
