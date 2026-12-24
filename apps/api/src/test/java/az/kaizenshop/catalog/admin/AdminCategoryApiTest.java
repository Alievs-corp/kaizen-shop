package az.kaizenshop.catalog.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.audit.AuditLog;
import az.kaizenshop.audit.AuditLogRepository;
import az.kaizenshop.catalog.Category;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.ResultActions;

class AdminCategoryApiTest extends ApiTest {

    @Autowired
    private AuditLogRepository auditLogs;

    @Test
    void generatesUniqueSlugsFromTheAzerbaijaniName() throws Exception {
        create(payload(null, "Yeni Əşyalar", null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.slug").value("yeni-esyalar"))
                .andExpect(jsonPath("$.data.name.az").value("Yeni Əşyalar"))
                .andExpect(jsonPath("$.data.name.ru").value(""))
                .andExpect(jsonPath("$.data.accent").value("cobalt"))
                .andExpect(jsonPath("$.data.active").value(true))
                .andExpect(jsonPath("$.data.productCount").value(0));
        create(payload("", "Yeni Əşyalar", null)).andExpect(jsonPath("$.data.slug").value("yeni-esyalar-2"));
        create(payload("Yeni Əşyalar", "Başqa", null))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void rejectsInvalidInput() throws Exception {
        create(payload(null, " ", null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data['name.az']").exists());
        Map<String, Object> badAccent = payload(null, "Rəng", null);
        badAccent.put("accent", "purple");
        create(badAccent).andExpect(status().isBadRequest()).andExpect(jsonPath("$.data.accent").exists());
        create(payload(null, "Yetim", UUID.randomUUID())).andExpect(status().isBadRequest());
    }

    @Test
    void refusesToPlaceACategoryInsideItself() throws Exception {
        Category parent = category("parent", null);
        Category child = category("child", parent);

        update(parent.getId(), payload("parent", "Ana", child.getId())).andExpect(status().isBadRequest());
        update(parent.getId(), payload("parent", "Ana", parent.getId())).andExpect(status().isBadRequest());
    }

    @Test
    void updatesKeepTheFlagsThatWereNotSent() throws Exception {
        Category category = category("old", null);
        jdbc.update("update categories set active = false, accent = 'mint', sort_order = 7");

        update(category.getId(), payload("", "Təzə ad", null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.slug").value("teze-ad"))
                .andExpect(jsonPath("$.data.active").value(false))
                .andExpect(jsonPath("$.data.accent").value("mint"))
                .andExpect(jsonPath("$.data.sortOrder").value(7));
    }

    @Test
    void cannotDeleteACategoryThatHasProducts() throws Exception {
        Category category = category("full", null);
        product("item", category, null, p -> variant(p, "", "5.00", 1));

        remove(category.getId())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false));
        mvc.perform(as(Role.ADMIN, get("/admin/categories")))
                .andExpect(jsonPath("$.data[0].productCount").value(1));
        assertThat(count("categories")).isEqualTo(1);
    }

    @Test
    void cannotDeleteACategoryThatHasChildren() throws Exception {
        Category parent = category("parent", null);
        category("child", parent);

        remove(parent.getId()).andExpect(status().isConflict());

        assertThat(count("categories")).isEqualTo(2);
    }

    @Test
    void everyWriteIsAudited() throws Exception {
        UUID actor = UUID.randomUUID();
        jdbc.update("insert into users (id, phone, role, status, locale, created_at, updated_at) "
                + "values (?, '+994500000009', 'ADMIN', 'ACTIVE', 'az', now(), now())", actor);
        String authorization = "Bearer " + jwt.issueAccess(actor, Role.ADMIN).token();

        String body = mvc.perform(body(post("/admin/categories"), payload(null, "Audit", null))
                        .header(HttpHeaders.AUTHORIZATION, authorization))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        UUID id = UUID.fromString(json.readTree(body).get("data").get("id").asString());
        mvc.perform(body(put("/admin/categories/" + id), payload("audit", "Yeni audit", null))
                        .header(HttpHeaders.AUTHORIZATION, authorization))
                .andExpect(status().isOk());
        mvc.perform(delete("/admin/categories/" + id).header(HttpHeaders.AUTHORIZATION, authorization))
                .andExpect(status().isOk());

        assertThat(auditLogs.findByEntityIdOrderByCreatedAtAsc(id))
                .extracting(AuditLog::getAction)
                .containsExactly("CATEGORY_CREATE", "CATEGORY_UPDATE", "CATEGORY_DELETE");
        assertThat(auditLogs.findByEntityIdOrderByCreatedAtAsc(id))
                .allSatisfy(log -> assertThat(log.getActorId()).isEqualTo(actor));
    }

    private static Map<String, Object> payload(String slug, String name, UUID parentId) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("slug", slug);
        payload.put("name", Map.of("az", name));
        payload.put("parentId", parentId);
        return payload;
    }

    private ResultActions create(Map<String, Object> payload) throws Exception {
        return mvc.perform(as(Role.STAFF, body(post("/admin/categories"), payload)));
    }

    private ResultActions update(UUID id, Map<String, Object> payload) throws Exception {
        return mvc.perform(as(Role.STAFF, body(put("/admin/categories/" + id), payload)));
    }

    private ResultActions remove(UUID id) throws Exception {
        return mvc.perform(as(Role.STAFF, delete("/admin/categories/" + id)));
    }
}
