package az.kaizenshop.seller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.security.Role;
import java.util.Map;
import java.util.UUID;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class AdminProductSellerTest extends SellerTest {

    private static final String ADMIN_PRODUCTS = "/admin/products";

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
    void showsTheSellerInTheListAndTheProduct() throws Exception {
        Product katana = stocked(ronin, "katana", figures, 3);
        product("own", figures, null, p -> variant(p, "", "5.00", 1));

        mvc.perform(as(Role.STAFF, get(ADMIN_PRODUCTS).param("sort", "name_asc")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].seller.id").value(ronin.id().toString()))
                .andExpect(jsonPath("$.data.content[0].seller.name").value("Ronin"))
                .andExpect(jsonPath("$.data.content[1].seller").value(Matchers.nullValue()));
        mvc.perform(as(Role.STAFF, get(ADMIN_PRODUCTS).param("sellerId", ronin.id().toString())))
                .andExpect(jsonPath("$.data.content[*].slug").value(Matchers.contains("katana")));
        mvc.perform(as(Role.STAFF, get(ADMIN_PRODUCTS).param("sellerId", akira.id().toString())))
                .andExpect(jsonPath("$.data.totalElements").value(0));
        JsonNode detail = data(as(Role.STAFF, get(ADMIN_PRODUCTS + "/" + katana.getId())), 200);
        assertThat(detail.at("/seller/name").asString()).isEqualTo("Ronin");
    }

    @Test
    void anAdminSetsMovesAndClearsTheSeller() throws Exception {
        Map<String, Object> content = saved("Katana");
        content.put("sellerId", ronin.id());
        JsonNode created = data(as(Role.ADMIN, body(post(ADMIN_PRODUCTS), content)), 201);
        assertThat(created.at("/seller/id").asString()).isEqualTo(ronin.id().toString());
        content.put("variants", created.get("variants"));

        content.put("sellerId", akira.id());
        assertThat(data(save(Role.ADMIN, id(created), content), 200).at("/seller/name").asString())
                .isEqualTo("Akira");
        content.put("sellerId", null);
        assertThat(data(save(Role.ADMIN, id(created), content), 200).get("seller").isNull()).isTrue();
        assertThat(sellerOf("products", id(created))).isNull();

        content.put("sellerId", UUID.randomUUID());
        mvc.perform(save(Role.ADMIN, id(created), content))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.sellerId").exists());
    }

    @Test
    void leavingTheSellerOutKeepsIt() throws Exception {
        Product katana = stocked(ronin, "katana", figures, 3);

        for (Role role : new Role[] {Role.STAFF, Role.ADMIN}) {
            JsonNode after = data(save(role, katana.getId(), edited(katana)), 200);
            assertThat(after.at("/seller/id").asString()).isEqualTo(ronin.id().toString());
        }
        assertThat(sellerOf("products", katana.getId())).isEqualTo(ronin.id().toString());
    }

    @Test
    void staffCannotChangeTheSeller() throws Exception {
        Product katana = stocked(ronin, "katana", figures, 3);
        Map<String, Object> content = edited(katana);

        content.put("sellerId", ronin.id());
        data(save(Role.STAFF, katana.getId(), content), 200);
        content.put("name", Map.of("az", "Dəyişdi"));
        content.put("sellerId", akira.id());
        data(save(Role.STAFF, katana.getId(), content), 403);
        content.put("sellerId", null);
        data(save(Role.STAFF, katana.getId(), content), 403);
        assertThat(sellerOf("products", katana.getId())).isEqualTo(ronin.id().toString());
        assertThat(jdbc.queryForObject("select name_az from products where id = ?", String.class, katana.getId()))
                .isEqualTo("Katana");

        Map<String, Object> fresh = saved("Yeni");
        fresh.put("sellerId", ronin.id());
        data(as(Role.STAFF, body(post(ADMIN_PRODUCTS), fresh)), 403);
        fresh.put("sellerId", null);
        data(as(Role.STAFF, body(post(ADMIN_PRODUCTS), fresh)), 201);
    }

    private MockHttpServletRequestBuilder save(
            Role role, UUID id, Map<String, Object> content) {
        return as(role, body(put(ADMIN_PRODUCTS + "/" + id), content));
    }

    private Map<String, Object> edited(Product product) {
        Map<String, Object> content = saved("Katana");
        Map<String, Object> variant = option(variantOf(product), "K-1", "12.00", 3);
        variant.put("previousStock", 3);
        content.put("variants", new Object[] {variant});
        return content;
    }

    private Map<String, Object> saved(String name) {
        Map<String, Object> content = content(figures, name, option(null, name + "-1", "10.00", 3));
        content.put("status", "ACTIVE");
        content.put("isNew", false);
        return content;
    }
}
