package az.kaizenshop.wishlist;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserRepository;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class StockAlertApiTest extends ApiTest {

    @Autowired
    private UserRepository users;

    private UUID aylin;
    private Product soldOut;

    @BeforeEach
    void seed() {
        User user = new User();
        user.setPhone("+994501112233");
        aylin = users.save(user).getId();
        Category figures = category("figures", null);
        soldOut = product("statue", figures, null, p -> variant(p, "", "10.00", 0));
    }

    @Test
    void subscribesOnceAndOnlyToSoldOutProducts() throws Exception {
        Product available = product("poster", soldOut.getCategory(), null, p -> variant(p, "", "10.00", 1));
        Product draft = product("draft", soldOut.getCategory(), null, p -> {
            p.setStatus(ProductStatus.DRAFT);
            variant(p, "", "10.00", 0);
        });
        mvc.perform(put("/stock-alerts/" + soldOut.getId())).andExpect(status().isUnauthorized());
        for (int attempt = 0; attempt < 2; attempt++) {
            mvc.perform(by(put("/stock-alerts/" + soldOut.getId())))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.length()").value(1));
        }
        mvc.perform(by(put("/stock-alerts/" + available.getId()))).andExpect(status().isConflict());
        mvc.perform(by(put("/stock-alerts/" + draft.getId()))).andExpect(status().isNotFound());
        mvc.perform(by(put("/stock-alerts/" + UUID.randomUUID()))).andExpect(status().isNotFound());
        mvc.perform(by(delete("/stock-alerts/" + soldOut.getId())))
                .andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void tellsSubscribersOnceWhenABulkUpdateRestocks() throws Exception {
        subscribe();
        restock(0);
        assertThat(count("notifications")).isZero();
        restock(5);
        restock(3);
        mvc.perform(by(get("/notifications")))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].kind").value("BACK_IN_STOCK"))
                .andExpect(jsonPath("$.data.content[0].product.slug").value("statue"));
        mvc.perform(by(get("/stock-alerts"))).andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void waitsUntilARestockedProductIsOnSaleAgain() throws Exception {
        subscribe();
        changeStatus("ARCHIVED");
        restock(5);
        assertThat(count("notifications")).isZero();
        changeStatus("ACTIVE");
        assertThat(count("notifications")).isEqualTo(1);
    }

    @Test
    void savingTheProductFormAlsoTellsSubscribers() throws Exception {
        subscribe();
        Map<String, Object> form = Map.of(
                "slug", "statue",
                "name", Map.of("az", "Heykəl"),
                "categoryId", soldOut.getCategory().getId(),
                "status", "ACTIVE",
                "isNew", false,
                "images", List.of(),
                "attributes", List.of(),
                "variants", List.of(Map.of("price", "10.00", "stock", 2, "active", true)));
        mvc.perform(as(Role.STAFF, body(put("/admin/products/" + soldOut.getId()), form))).andExpect(status().isOk());
        assertThat(count("notifications")).isEqualTo(1);
    }

    private void subscribe() throws Exception {
        mvc.perform(by(put("/stock-alerts/" + soldOut.getId()))).andExpect(status().isOk());
    }

    private void restock(int stock) throws Exception {
        Map<String, Object> change =
                Map.of("productIds", List.of(soldOut.getId()), "stock", Map.of("mode", "SET", "value", stock));
        mvc.perform(as(Role.STAFF, body(post("/admin/products/bulk"), change))).andExpect(status().isOk());
    }

    private void changeStatus(String status) throws Exception {
        mvc.perform(as(
                        Role.STAFF,
                        body(patch("/admin/products/" + soldOut.getId() + "/status"), Map.of("status", status))))
                .andExpect(status().isOk());
    }

    private MockHttpServletRequestBuilder by(MockHttpServletRequestBuilder request) {
        return request.header(
                HttpHeaders.AUTHORIZATION, "Bearer " + jwt.issueAccess(aylin, Role.CUSTOMER).token());
    }
}
