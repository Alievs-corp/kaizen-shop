package az.kaizenshop.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.support.ApiTest;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;

class AdminPermissionTest extends ApiTest {

    @Test
    void anonymousCallersAreRejected() throws Exception {
        for (AbstractMockHttpServletRequestBuilder<?> request : adminRequests(UUID.randomUUID())) {
            mvc.perform(request).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.success").value(false));
        }
    }

    @Test
    void customersAndSellersAreForbiddenAndChangeNothing() throws Exception {
        Category category = category("figures", null);

        for (Role role : List.of(Role.CUSTOMER, Role.SELLER)) {
            for (AbstractMockHttpServletRequestBuilder<?> request : adminRequests(category.getId())) {
                mvc.perform(as(role, request))
                        .andExpect(status().isForbidden())
                        .andExpect(jsonPath("$.success").value(false));
            }
        }

        assertThat(count("categories")).isEqualTo(1);
        assertThat(count("audit_logs")).isZero();
    }

    @Test
    void staffAndAdminsCanReadTheAdminPanel() throws Exception {
        for (Role role : List.of(Role.STAFF, Role.ADMIN)) {
            mvc.perform(as(role, get("/admin/dashboard"))).andExpect(status().isOk());
            mvc.perform(as(role, get("/admin/categories"))).andExpect(status().isOk());
            mvc.perform(as(role, get("/admin/products")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content").isArray())
                    .andExpect(jsonPath("$.data.size").value(24));
        }
    }

    @Test
    void revokedAccessTokensAreRejected() throws Exception {
        UUID admin = UUID.randomUUID();
        String token = accessToken(admin, Role.ADMIN);
        jdbc.update("delete from user_sessions where user_id = ?", admin);

        mvc.perform(get("/admin/dashboard").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshTokensAreNotAccessTokens() throws Exception {
        UUID admin = UUID.randomUUID();
        accessToken(admin, Role.ADMIN);
        String refresh = jwt.issueRefresh(
                        admin, session(admin), UUID.randomUUID(), Instant.now().plusSeconds(600))
                .token();

        mvc.perform(get("/admin/dashboard").header(HttpHeaders.AUTHORIZATION, "Bearer " + refresh))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void dashboardCountsTheCatalogue() throws Exception {
        Category figures = category("figures", null);
        category("apparel", null);
        franchise("ronin");
        product("in-stock", figures, null, p -> variant(p, "", "10.00", 20));
        product("low-stock", figures, null, p -> {
            variant(p, "S", "10.00", 2);
            variant(p, "M", "10.00", 3);
        });
        product("sold-out", figures, null, p -> variant(p, "", "10.00", 0));
        product("draft", figures, null, p -> {
            p.setStatus(ProductStatus.DRAFT);
            variant(p, "", "10.00", 0);
        });
        jdbc.update("insert into users (id, phone, role, status, locale, created_at, updated_at) "
                + "values (random_uuid(), '+994500000001', 'CUSTOMER', 'ACTIVE', 'az', now(), now()), "
                + "(random_uuid(), '+994500000002', 'STAFF', 'ACTIVE', 'az', now(), now())");

        mvc.perform(as(Role.ADMIN, get("/admin/dashboard")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.productCount").value(4))
                .andExpect(jsonPath("$.data.activeProductCount").value(3))
                .andExpect(jsonPath("$.data.outOfStockCount").value(1))
                .andExpect(jsonPath("$.data.lowStockCount").value(1))
                .andExpect(jsonPath("$.data.categoryCount").value(2))
                .andExpect(jsonPath("$.data.franchiseCount").value(1))
                .andExpect(jsonPath("$.data.customerCount").value(1));
    }

    private List<AbstractMockHttpServletRequestBuilder<?>> adminRequests(UUID categoryId) {
        Map<String, Object> payload = Map.of("name", Map.of("az", "Yeni"));
        return List.of(
                get("/admin/dashboard"),
                get("/admin/categories"),
                get("/admin/products"),
                get("/admin/products/" + categoryId),
                body(post("/admin/products"), payload),
                body(put("/admin/products/" + categoryId), payload),
                body(patch("/admin/products/" + categoryId + "/status"), Map.of("status", "ACTIVE")),
                body(post("/admin/products/bulk"), Map.of("productIds", List.of(categoryId))),
                multipart("/admin/media/images").file("file", new byte[] {1}),
                get("/admin/franchises"),
                body(post("/admin/franchises"), payload),
                body(put("/admin/franchises/" + categoryId), payload),
                delete("/admin/franchises/" + categoryId),
                get("/admin/branches"),
                body(post("/admin/branches"), payload),
                body(put("/admin/branches/" + categoryId), payload),
                delete("/admin/branches/" + categoryId),
                get("/admin/product-requests"),
                body(patch("/admin/product-requests/" + categoryId + "/status"), Map.of("status", "APPROVED")),
                get("/admin/reviews"),
                body(patch("/admin/reviews/" + categoryId + "/status"), Map.of("status", "APPROVED", "revision", 1)),
                body(put("/admin/reviews/" + categoryId + "/reply"), Map.of("text", "Salam")),
                delete("/admin/reviews/" + categoryId + "/reply"),
                get("/admin/mystery-boxes"),
                body(post("/admin/mystery-boxes"), payload),
                body(put("/admin/mystery-boxes/" + categoryId), payload),
                delete("/admin/mystery-boxes/" + categoryId),
                get("/admin/activity/events"),
                body(post("/admin/activity/events"), payload),
                body(put("/admin/activity/events/" + categoryId), payload),
                delete("/admin/activity/events/" + categoryId),
                get("/admin/activity/giveaways"),
                body(post("/admin/activity/giveaways"), payload),
                body(put("/admin/activity/giveaways/" + categoryId), payload),
                delete("/admin/activity/giveaways/" + categoryId),
                get("/admin/activity/quests"),
                body(post("/admin/activity/quests"), payload),
                body(put("/admin/activity/quests/" + categoryId), payload),
                delete("/admin/activity/quests/" + categoryId),
                get("/admin/activity/quests/" + categoryId + "/submissions"),
                body(patch("/admin/activity/quests/" + categoryId + "/submissions/" + categoryId + "/status"), payload),
                get("/admin/activity/news"),
                body(post("/admin/activity/news"), payload),
                body(put("/admin/activity/news/" + categoryId), payload),
                delete("/admin/activity/news/" + categoryId),
                get("/admin/activity/events/" + categoryId + "/registrations"),
                get("/admin/activity/giveaways/" + categoryId + "/entries"),
                body(post("/admin/activity/giveaways/" + categoryId + "/draw"), payload),
                get("/admin/faq"),
                body(post("/admin/faq"), payload),
                body(put("/admin/faq/" + categoryId), payload),
                delete("/admin/faq/" + categoryId),
                get("/admin/support/staff"),
                get("/admin/support/conversations"),
                get("/admin/support/conversations/" + categoryId),
                get("/admin/support/conversations/" + categoryId + "/messages"),
                body(post("/admin/support/conversations/" + categoryId + "/messages"), Map.of("text", "Salam")),
                body(post("/admin/support/conversations/" + categoryId + "/read"), Map.of("messageId", categoryId)),
                body(patch("/admin/support/conversations/" + categoryId + "/status"), Map.of("status", "CLOSED")),
                body(put("/admin/support/conversations/" + categoryId + "/assignee"), Map.of()),
                get("/admin/broadcasts"),
                get("/admin/broadcasts/audience"),
                get("/admin/broadcasts/" + categoryId),
                body(post("/admin/broadcasts"), Map.of("channel", "SMS", "text", Map.of("az", "Salam"))),
                body(put("/admin/broadcasts/" + categoryId), Map.of("channel", "SMS", "text", Map.of("az", "Salam"))),
                delete("/admin/broadcasts/" + categoryId),
                post("/admin/broadcasts/" + categoryId + "/send"),
                post("/admin/broadcasts/" + categoryId + "/cancel"),
                post("/admin/broadcasts/" + categoryId + "/retry"),
                get("/admin/customers"),
                get("/admin/customers/" + categoryId),
                get("/admin/orders"),
                get("/admin/orders/" + categoryId),
                body(patch("/admin/orders/" + categoryId + "/status"), Map.of("status", "PREPARING")),
                get("/admin/delivery-zones"),
                body(post("/admin/delivery-zones"), payload),
                body(put("/admin/delivery-zones/" + categoryId), payload),
                delete("/admin/delivery-zones/" + categoryId),
                get("/admin/staff"),
                get("/admin/staff/" + categoryId),
                body(post("/admin/staff"), Map.of("phone", "+994501112233", "name", "Leyla", "role", "ADMIN")),
                body(put("/admin/staff/" + categoryId), Map.of("name", "Leyla", "role", "ADMIN", "status", "ACTIVE")),
                delete("/admin/staff/" + categoryId),
                get("/admin/settings"),
                body(put("/admin/settings"), Map.of()),
                body(post("/admin/categories"), payload),
                body(put("/admin/categories/" + categoryId), payload),
                get("/admin/loyalty/rules"),
                body(put("/admin/loyalty/rules"), payload),
                get("/admin/loyalty/accounts"),
                get("/admin/loyalty/accounts/" + categoryId + "/entries"),
                body(post("/admin/loyalty/accounts/" + categoryId + "/adjustments"), payload),
                get("/admin/campaigns"),
                body(post("/admin/campaigns"), payload),
                body(put("/admin/campaigns/" + categoryId), payload),
                delete("/admin/campaigns/" + categoryId),
                get("/admin/promo-codes"),
                body(post("/admin/promo-codes"), payload),
                body(put("/admin/promo-codes/" + categoryId), payload),
                delete("/admin/promo-codes/" + categoryId),
                get("/admin/certificates"),
                get("/admin/certificates/" + categoryId + "/entries"),
                body(post("/admin/certificates"), payload),
                body(patch("/admin/certificates/" + categoryId + "/status"), Map.of("active", false)),
                delete("/admin/categories/" + categoryId));
    }
}
