package az.kaizenshop.catalog.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Franchise;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import java.util.Map;
import org.junit.jupiter.api.Test;

class AdminFranchiseApiTest extends ApiTest {

    @Test
    void createsRenamesAndHidesAUniverse() throws Exception {
        String response = mvc.perform(as(Role.STAFF, body(
                        post("/admin/franchises"), Map.of("name", Map.of("az", "Göy Qılınc"), "accent", "mint"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.slug").value("goy-qilinc"))
                .andReturn()
                .getResponse()
                .getContentAsString();
        String id = json.readTree(response).get("data").get("id").asString();

        mvc.perform(as(Role.STAFF, body(
                        put("/admin/franchises/" + id),
                        Map.of("slug", "goy-qilinc", "name", Map.of("az", "Yeni ad"), "active", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accent").value("mint"));
        mvc.perform(get("/franchises")).andExpect(jsonPath("$.data.length()").value(0));
        assertThat(count("audit_logs")).isEqualTo(2);
    }

    @Test
    void refusesATakenSlugAndDeletingAUniverseInUse() throws Exception {
        Franchise used = franchise("used");
        Franchise free = franchise("free");
        product("item", category("figures", null), used, p -> {
            p.setStatus(ProductStatus.ARCHIVED);
            variant(p, "", "5.00", 1);
        });

        mvc.perform(as(Role.STAFF, body(
                        put("/admin/franchises/" + free.getId()),
                        Map.of("slug", "used", "name", Map.of("az", "Ad")))))
                .andExpect(status().isConflict());
        mvc.perform(as(Role.STAFF, get("/admin/franchises")))
                .andExpect(jsonPath("$.data[?(@.slug == 'used')].productCount").value(1));
        mvc.perform(as(Role.STAFF, delete("/admin/franchises/" + used.getId()))).andExpect(status().isConflict());
        mvc.perform(as(Role.STAFF, delete("/admin/franchises/" + free.getId()))).andExpect(status().isOk());
        assertThat(count("franchises")).isEqualTo(1);
    }
}
