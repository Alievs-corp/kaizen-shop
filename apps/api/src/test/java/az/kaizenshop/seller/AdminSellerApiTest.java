package az.kaizenshop.seller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class AdminSellerApiTest extends SellerTest {

    @Test
    void createsAnAccountForANewPhone() throws Exception {
        JsonNode seller = create(SELLERS, Map.of("phone", "+994 55 111 22 33", "name", " Əjdaha Evi "));

        assertThat(seller.get("name").asString()).isEqualTo("Əjdaha Evi");
        assertThat(seller.get("slug").asString()).isEqualTo("ejdaha-evi");
        assertThat(seller.get("active").asBoolean()).isTrue();
        assertThat(seller.get("productCount").asInt()).isZero();
        assertThat(seller.at("/owner/phone").asString()).isEqualTo("+994551112233");
        assertThat(seller.at("/owner/name").isNull()).isTrue();
        assertThat(jdbc.queryForObject("select role from users where phone = '+994551112233'", String.class))
                .isEqualTo("SELLER");
        data(as(Role.ADMIN, get(SELLERS + "/" + id(seller))), 200);
        data(as(Role.ADMIN, get(SELLERS + "/" + UUID.randomUUID())), 404);
    }

    @Test
    void promotesACustomerAndKeepsTheirName() throws Exception {
        User customer = customer(1);
        jdbc.update("update users set name = 'Aysel' where id = ?", customer.getId());

        JsonNode seller = create(SELLERS, Map.of("phone", customer.getPhone(), "name", "Ronin"));

        assertThat(seller.at("/owner/id").asString()).isEqualTo(customer.getId().toString());
        assertThat(seller.at("/owner/name").asString()).isEqualTo("Aysel");
        data(by(customer, get("/seller/me")), 200);
    }

    @Test
    void refusesAccountsThatCannotBecomeASeller() throws Exception {
        User blocked = customer(1);
        jdbc.update("update users set status = 'BLOCKED' where id = ?", blocked.getId());
        User staff = customer(2);
        jdbc.update("update users set role = 'STAFF' where id = ?", staff.getId());
        User admin = customer(3);
        jdbc.update("update users set role = 'ADMIN' where id = ?", admin.getId());
        shop("Ronin", 4);

        for (String phone : List.of(blocked.getPhone(), staff.getPhone(), admin.getPhone(), "+994550000004")) {
            data(as(Role.ADMIN, body(post(SELLERS), Map.of("phone", phone, "name", "Yeni"))), 409);
        }
        assertThat(count("seller")).isEqualTo(1);
        assertThat(jdbc.queryForObject("select role from users where id = ?", String.class, staff.getId()))
                .isEqualTo("STAFF");
    }

    @Test
    void namesTheFieldThatIsWrong() throws Exception {
        mvc.perform(as(Role.ADMIN, body(post(SELLERS), Map.of("phone", "123", "name", "Ronin"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.phone").exists());
        mvc.perform(as(Role.ADMIN, body(post(SELLERS), Map.of("name", " "))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.phone").exists())
                .andExpect(jsonPath("$.data.name").exists());
        Shop shop = shop("Ronin", 1);
        mvc.perform(as(Role.ADMIN, body(put(SELLERS + "/" + shop.id()), Map.of("name", "Ronin"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.active").exists());
        assertThat(count("seller")).isEqualTo(1);
    }

    @Test
    void sameNamesGetDifferentSlugsAndRenamingKeepsThem() throws Exception {
        shop("Ronin", 1);
        Shop second = shop("Ronin", 2);

        JsonNode renamed = data(
                as(Role.ADMIN, body(put(SELLERS + "/" + second.id()), Map.of("name", "Akira", "active", true))), 200);

        assertThat(renamed.get("name").asString()).isEqualTo("Akira");
        assertThat(renamed.get("slug").asString()).isEqualTo("ronin-2");
    }

    @Test
    void deactivatingClosesTheSellerPanelAndLeavesTheProducts() throws Exception {
        Shop shop = shop("Ronin", 1);
        stocked(shop, "katana", category("figures", null), 3);
        data(by(shop, get("/seller/me")), 200);

        JsonNode closed = activate(shop, false);

        assertThat(closed.get("active").asBoolean()).isFalse();
        assertThat(closed.get("productCount").asInt()).isEqualTo(1);
        data(by(shop, get("/seller/me")), 403);
        data(by(shop, body(post(PRODUCTS), Map.of())), 403);
        data(get("/products/katana"), 200);
        activate(shop, true);
        data(by(shop, get("/seller/me")), 200);
    }

    @Test
    void listsSearchesFiltersAndSorts() throws Exception {
        Shop akira = shop("Akira", 1);
        Shop dragon = shop("Əjdaha", 2);
        Shop ronin = shop("Ronin", 3);
        var figures = category("figures", null);
        stocked(ronin, "a", figures, 1);
        stocked(ronin, "b", figures, 1);
        stocked(akira, "c", figures, 1);
        activate(akira, false);

        listed(get(SELLERS), "Ronin", "Əjdaha", "Akira");
        listed(get(SELLERS).param("sort", "name_asc"), "Akira", "Ronin", "Əjdaha");
        listed(get(SELLERS).param("sort", "created_asc"), "Akira", "Əjdaha", "Ronin");
        listed(get(SELLERS).param("sort", "products_desc"), "Ronin", "Akira", "Əjdaha");
        listed(get(SELLERS).param("q", "ejdaha"), "Əjdaha");
        listed(get(SELLERS).param("q", "055 000 00 03"), "Ronin");
        listed(get(SELLERS).param("q", "nobody"));
        listed(get(SELLERS).param("active", "false"), "Akira");
        listed(get(SELLERS).param("active", "true").param("sort", "name_asc"), "Ronin", "Əjdaha");
        mvc.perform(as(Role.ADMIN, get(SELLERS).param("size", "2").param("page", "1")))
                .andExpect(jsonPath("$.data.totalElements").value(3))
                .andExpect(jsonPath("$.data.content.length()").value(1))
                .andExpect(jsonPath("$.data.content[0].owner.phone").value("+994550000001"));
        assertThat(dragon.id()).isNotNull();
    }

    @Test
    void changesAreAuditedOnce() throws Exception {
        Shop shop = shop("Ronin", 1);
        activate(shop, true);
        activate(shop, false);

        assertThat(jdbc.queryForList(
                        "select action from audit_logs where entity_id = ? order by created_at", String.class, shop.id()))
                .containsExactly("SELLER_CREATE", "SELLER_UPDATE");
    }

    @Test
    void onlyAdminsManageSellers() throws Exception {
        Shop shop = shop("Ronin", 1);
        for (Role role : List.of(Role.STAFF, Role.CUSTOMER, Role.SELLER)) {
            data(as(role, get(SELLERS)), 403);
            data(as(role, get(SELLERS + "/" + shop.id())), 403);
            data(as(role, body(post(SELLERS), Map.of("phone", "+994551112233", "name", "Yeni"))), 403);
            data(as(role, body(put(SELLERS + "/" + shop.id()), Map.of("name", "Yeni", "active", false))), 403);
        }
        assertThat(count("seller")).isEqualTo(1);
    }

    private JsonNode activate(Shop shop, boolean active) throws Exception {
        String name = jdbc.queryForObject("select name from seller where id = ?", String.class, shop.id());
        return data(
                as(Role.ADMIN, body(put(SELLERS + "/" + shop.id()), Map.of("name", name, "active", active))), 200);
    }

    private void listed(MockHttpServletRequestBuilder request, String... names) throws Exception {
        var answer = mvc.perform(as(Role.ADMIN, request)).andExpect(status().isOk());
        var listed = jsonPath("$.data.content[*].name");
        if (names.length == 0) {
            answer.andExpect(listed.value(Matchers.empty()));
        } else {
            answer.andExpect(listed.value(Matchers.contains(names)));
        }
    }
}
