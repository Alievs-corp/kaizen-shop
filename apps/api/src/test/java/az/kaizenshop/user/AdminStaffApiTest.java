package az.kaizenshop.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Permission;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class AdminStaffApiTest extends ApiTest {

    private static final String STAFF = "/admin/staff";
    private static final String PHONE = "+994501112233";
    private static final Map<Permission, String> LISTS = Map.ofEntries(
            Map.entry(Permission.CATALOG, "/admin/categories"),
            Map.entry(Permission.MYSTERY_BOXES, "/admin/mystery-boxes"),
            Map.entry(Permission.WISHLIST, "/admin/product-requests"),
            Map.entry(Permission.REVIEWS, "/admin/reviews"),
            Map.entry(Permission.ACTIVITY, "/admin/activity/events"),
            Map.entry(Permission.SUPPORT, "/admin/support/conversations"),
            Map.entry(Permission.BROADCASTS, "/admin/broadcasts"),
            Map.entry(Permission.LOYALTY, "/admin/loyalty/accounts"),
            Map.entry(Permission.BRANCHES, "/admin/branches"),
            Map.entry(Permission.CUSTOMERS, "/admin/customers"),
            Map.entry(Permission.ORDERS, "/admin/orders"),
            Map.entry(Permission.ANALYTICS, "/admin/analytics/sales"));

    private UUID admin;
    private String adminToken;

    @BeforeEach
    void signInAdmin() {
        admin = UUID.randomUUID();
        adminToken = accessToken(admin, Role.ADMIN);
    }

    @Test
    void eachPermissionOpensOnlyItsOwnModule() throws Exception {
        assertThat(LISTS).containsOnlyKeys(Permission.values());
        for (Permission granted : Permission.values()) {
            UUID id = staff("+99450000000" + granted.ordinal(), List.of(granted.name()));
            String token = jwt.issueAccess(id, session(id)).token();

            for (Map.Entry<Permission, String> list : LISTS.entrySet()) {
                call(get(list.getValue()), token)
                        .andExpect(list.getKey() == granted ? status().isOk() : status().isForbidden());
            }
            call(get("/admin/dashboard"), token).andExpect(status().isOk());
            call(get(STAFF), token).andExpect(status().isForbidden());
        }
    }

    @Test
    void pickersCanReadProductsWithoutChangingThem() throws Exception {
        UUID id = staff(PHONE, List.of("MYSTERY_BOXES"));
        String token = jwt.issueAccess(id, session(id)).token();

        call(get("/admin/products"), token).andExpect(status().isOk());
        call(get("/admin/franchises"), token).andExpect(status().isOk());
        call(body(post("/admin/franchises"), Map.of("name", Map.of("az", "Yeni"))), token)
                .andExpect(status().isForbidden());
        assertThat(count("franchises")).isZero();
    }

    @Test
    void changesApplyToATokenThatIsAlreadyIssued() throws Exception {
        UUID id = staff(PHONE, List.of("REVIEWS"));
        String token = jwt.issueAccess(id, session(id)).token();
        call(get("/admin/reviews"), token).andExpect(status().isOk());

        update(id, "STAFF", "ACTIVE", List.of("CATALOG")).andExpect(status().isOk());
        call(get("/admin/reviews"), token).andExpect(status().isForbidden());
        call(get("/admin/categories"), token).andExpect(status().isOk());

        call(delete(STAFF + "/" + id), adminToken).andExpect(status().isOk());
        call(get("/admin/categories"), token).andExpect(status().isForbidden());
        call(get("/me"), token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.data.permissions").isEmpty());
        assertThat(count("user_permissions")).isZero();
    }

    @Test
    void blockingEndsEverySessionForGood() throws Exception {
        UUID id = staff(PHONE, List.of("REVIEWS"));
        String token = jwt.issueAccess(id, session(id)).token();

        update(id, "STAFF", "BLOCKED", List.of("REVIEWS")).andExpect(status().isOk());
        call(get("/admin/reviews"), token).andExpect(status().isUnauthorized());

        update(id, "STAFF", "ACTIVE", List.of("REVIEWS")).andExpect(status().isOk());
        call(get("/admin/reviews"), token).andExpect(status().isUnauthorized());
    }

    @Test
    void privilegedChangesAreAudited() throws Exception {
        UUID id = staff(PHONE, List.of("REVIEWS"));
        update(id, "ADMIN", "ACTIVE", List.of()).andExpect(status().isOk());
        update(id, "ADMIN", "ACTIVE", List.of()).andExpect(status().isOk());
        call(delete(STAFF + "/" + id), adminToken).andExpect(status().isOk());

        assertThat(jdbc.queryForList(
                        "select action from audit_logs where entity_id = ? and actor_id = ? order by created_at",
                        String.class,
                        id,
                        admin))
                .containsExactly("STAFF_CREATE", "STAFF_UPDATE", "STAFF_REMOVE");
    }

    @Test
    void anExistingCustomerIsPromotedOnce() throws Exception {
        UUID customer = UUID.randomUUID();
        accessToken(customer, Role.CUSTOMER);
        jdbc.update("update users set phone = ?, login_phone = ? where id = ?", PHONE, PHONE, customer);

        assertThat(staff("+994 50 111 22 33", List.of("SUPPORT"))).isEqualTo(customer);
        create(PHONE, "STAFF", List.of("SUPPORT")).andExpect(status().isConflict());
    }

    @Test
    void adminsCannotChangeThemselvesAndBadInputIsRejected() throws Exception {
        update(admin, "STAFF", "ACTIVE", List.of()).andExpect(status().isConflict());
        call(delete(STAFF + "/" + admin), adminToken).andExpect(status().isConflict());

        create(PHONE, "CUSTOMER", List.of()).andExpect(status().isBadRequest()).andExpect(jsonPath("$.data.role").exists());
        create(PHONE, "STAFF", List.of("EVERYTHING")).andExpect(status().isBadRequest());
        create("123", "STAFF", List.of()).andExpect(status().isBadRequest());

        UUID customer = UUID.randomUUID();
        accessToken(customer, Role.CUSTOMER);
        update(customer, "ADMIN", "ACTIVE", List.of()).andExpect(status().isNotFound());
        call(get(STAFF + "/" + customer), adminToken).andExpect(status().isNotFound());
    }

    @Test
    void staffAreSearchedFilteredAndSorted() throws Exception {
        accessToken(UUID.randomUUID(), Role.CUSTOMER);
        staff(PHONE, List.of("REVIEWS", "CATALOG"));

        call(get(STAFF).param("sort", "role_asc"), adminToken)
                .andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.content[0].role").value("ADMIN"))
                .andExpect(jsonPath("$.data.content[0].permissions.length()").value(Permission.values().length));
        call(get(STAFF).param("q", "leyl"), adminToken)
                .andExpect(jsonPath("$.data.content.length()").value(1))
                .andExpect(jsonPath("$.data.content[0].permissions[0]").value("CATALOG"))
                .andExpect(jsonPath("$.data.content[0].permissions[1]").value("REVIEWS"));
        call(get(STAFF).param("q", "50 111"), adminToken).andExpect(jsonPath("$.data.totalElements").value(1));
        call(get(STAFF).param("role", "STAFF").param("status", "BLOCKED"), adminToken)
                .andExpect(jsonPath("$.data.totalElements").value(0));
    }

    @Test
    void onlyPeopleWithTheSupportPermissionCanBeAssigned() throws Exception {
        UUID support = staff(PHONE, List.of("SUPPORT"));
        staff("+994502223344", List.of("CATALOG"));

        JsonNode people = data(call(get("/admin/support/staff"), adminToken));

        assertThat(people).extracting(person -> person.get("id").asString())
                .containsExactlyInAnyOrder(admin.toString(), support.toString());
    }

    private UUID staff(String phone, List<String> permissions) throws Exception {
        JsonNode created = data(create(phone, "STAFF", permissions).andExpect(status().isCreated()));
        return UUID.fromString(created.get("id").asString());
    }

    private ResultActions create(String phone, String role, List<String> permissions) throws Exception {
        return call(
                body(post(STAFF), Map.of("phone", phone, "name", "Leyla", "role", role, "permissions", permissions)),
                adminToken);
    }

    private ResultActions update(UUID id, String role, String status, List<String> permissions) throws Exception {
        return call(
                body(
                        put(STAFF + "/" + id),
                        Map.of("name", "Leyla", "role", role, "status", status, "permissions", permissions)),
                adminToken);
    }

    private ResultActions call(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    private JsonNode data(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString()).get("data");
    }
}
