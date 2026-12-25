package az.kaizenshop.wishlist;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class ProductRequestApiTest extends ApiTest {

    private static final String REQUESTS = "/wishlist/requests";

    @Autowired
    private UserRepository users;

    private UUID aylin;
    private UUID murad;

    @BeforeEach
    void seed() {
        aylin = user("+994501112233", "Aylin");
        murad = user("+994501112244", null);
    }

    @Test
    void guestsReadApprovedRequestsButCannotAskOrVote() throws Exception {
        UUID waiting = request(aylin, "Göy Əjdaha fiquru");
        UUID shown = approved(aylin, "Ay Qılıncı posteri");

        mvc.perform(get(REQUESTS))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].id").value(shown.toString()))
                .andExpect(jsonPath("$.data.content[0].voted").value(false));
        for (MockHttpServletRequestBuilder request : List.of(
                body(post(REQUESTS), Map.of("name", "Poster")),
                put(REQUESTS + "/" + shown + "/vote"),
                delete(REQUESTS + "/" + shown + "/vote"),
                get(REQUESTS + "/mine"))) {
            mvc.perform(request).andExpect(status().isUnauthorized());
        }
        mvc.perform(by(murad, put(REQUESTS + "/" + waiting + "/vote"))).andExpect(status().isNotFound());
    }

    @Test
    void anAccountVotesOnceHoweverOftenItAsks() throws Exception {
        UUID id = approved(aylin, "Ay Qılıncı posteri");
        for (int attempt = 0; attempt < 3; attempt++) {
            mvc.perform(by(murad, put(REQUESTS + "/" + id + "/vote")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.voted").value(true))
                    .andExpect(jsonPath("$.data.voteCount").value(2));
        }
        mvc.perform(by(murad, get(REQUESTS))).andExpect(jsonPath("$.data.content[0].voted").value(true));
        for (int attempt = 0; attempt < 2; attempt++) {
            mvc.perform(by(murad, delete(REQUESTS + "/" + id + "/vote")))
                    .andExpect(jsonPath("$.data.voted").value(false))
                    .andExpect(jsonPath("$.data.voteCount").value(1));
        }
    }

    @Test
    void theSameProductIsOneRequestAndOneMoreVote() throws Exception {
        UUID id = request(aylin, "Göy Əjdaha fiquru");
        mvc.perform(by(murad, body(post(REQUESTS), Map.of("name", " GOY  ejdaha, FIQURU "))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").value(id.toString()))
                .andExpect(jsonPath("$.data.voteCount").value(2));
        assertThat(count("product_requests")).isEqualTo(1);
    }

    @Test
    void namesInCyrillicStayApart() throws Exception {
        assertThat(request(aylin, "Фигурка дракона")).isNotEqualTo(request(aylin, "Плакат"));
    }

    @Test
    void rejectsUnusableNamesAndLinks() throws Exception {
        for (String name : List.of("", "   ", "!!!", "x".repeat(161))) {
            mvc.perform(by(aylin, body(post(REQUESTS), Map.of("name", name))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.data.name").exists());
        }
        for (String link : List.of("javascript:alert(1)", "shop.example/x", "https://", "ftp://shop.example/x", "https://a b")) {
            mvc.perform(by(aylin, body(post(REQUESTS), Map.of("name", "Poster", "link", link))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.data.link").exists());
        }
        assertThat(count("product_requests")).isZero();
    }

    @Test
    void anAccountAsksForAFewProductsADay() throws Exception {
        for (int i = 0; i < ProductRequestService.MAX_REQUESTS_PER_DAY; i++) {
            request(aylin, "Poster " + i);
        }
        mvc.perform(by(aylin, body(post(REQUESTS), Map.of("name", "Poster 99"))))
                .andExpect(status().isTooManyRequests());
        request(murad, "Poster 99");
    }

    @Test
    void declinedRequestsStayHiddenAndCannotBeAskedAgain() throws Exception {
        UUID id = request(aylin, "Poster");
        change(id, Map.of("status", "REJECTED"), 200);
        mvc.perform(get(REQUESTS)).andExpect(jsonPath("$.data.totalElements").value(0));
        mvc.perform(by(aylin, get(REQUESTS + "/mine")))
                .andExpect(jsonPath("$.data.content[0].status").value("REJECTED"));
        mvc.perform(by(murad, body(post(REQUESTS), Map.of("name", "poster")))).andExpect(status().isConflict());
    }

    @Test
    void votersHearOnceThatTheirProductArrived() throws Exception {
        UUID id = approved(aylin, "Poster");
        mvc.perform(by(murad, put(REQUESTS + "/" + id + "/vote"))).andExpect(status().isOk());
        Product draft = product("draft", category("posters", null), null, p -> {
            p.setStatus(ProductStatus.DRAFT);
            variant(p, "", "10.00", 1);
        });
        Product poster = product("poster", draft.getCategory(), null, p -> variant(p, "", "10.00", 1));

        change(id, Map.of("status", "FULFILLED"), 400);
        change(id, Map.of("status", "FULFILLED", "productId", draft.getId()), 400);
        change(id, Map.of("status", "PENDING"), 400);
        assertThat(count("notifications")).isZero();
        change(id, Map.of("status", "FULFILLED", "productId", poster.getId()), 200);
        change(id, Map.of("status", "FULFILLED", "productId", poster.getId()), 409);

        for (UUID voter : List.of(aylin, murad)) {
            mvc.perform(by(voter, get("/notifications?unread=true")))
                    .andExpect(jsonPath("$.data.totalElements").value(1))
                    .andExpect(jsonPath("$.data.content[0].kind").value("REQUEST_FULFILLED"))
                    .andExpect(jsonPath("$.data.content[0].product.slug").value("poster"));
        }
        mvc.perform(by(aylin, post("/notifications/read"))).andExpect(status().isOk());
        mvc.perform(by(aylin, get("/notifications?unread=true")))
                .andExpect(jsonPath("$.data.totalElements").value(0));
        mvc.perform(by(murad, get("/notifications?unread=true")))
                .andExpect(jsonPath("$.data.totalElements").value(1));
    }

    @Test
    void staffSeeTheMostWantedFirst() throws Exception {
        request(aylin, "Bir");
        UUID wanted = approved(aylin, "Əjdaha");
        mvc.perform(by(murad, put(REQUESTS + "/" + wanted + "/vote"))).andExpect(status().isOk());

        mvc.perform(as(Role.STAFF, get("/admin/product-requests")))
                .andExpect(jsonPath("$.data.content[0].id").value(wanted.toString()))
                .andExpect(jsonPath("$.data.content[0].voteCount").value(2))
                .andExpect(jsonPath("$.data.content[0].authorName").value("Aylin"));
        mvc.perform(as(Role.STAFF, get("/admin/product-requests?sort=votes_asc&status=PENDING")))
                .andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(as(Role.STAFF, get("/admin/product-requests").param("q", "ejd")))
                .andExpect(jsonPath("$.data.totalElements").value(1));
        assertThat(count("audit_logs")).isEqualTo(1);
    }

    private UUID request(UUID userId, String name) throws Exception {
        return create(userId, body(post(REQUESTS), Map.of("name", name, "link", "https://shop.example/item")));
    }

    private UUID approved(UUID userId, String name) throws Exception {
        UUID id = request(userId, name);
        change(id, Map.of("status", "APPROVED"), 200);
        return id;
    }

    private void change(UUID id, Map<String, Object> change, int expected) throws Exception {
        mvc.perform(as(Role.STAFF, body(patch("/admin/product-requests/" + id + "/status"), change)))
                .andExpect(status().is(expected));
    }

    private UUID create(UUID userId, MockHttpServletRequestBuilder request) throws Exception {
        String response = mvc.perform(by(userId, request))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return UUID.fromString(json.readTree(response).get("data").get("id").asString());
    }

    private <B extends AbstractMockHttpServletRequestBuilder<B>> B by(
            UUID userId, AbstractMockHttpServletRequestBuilder<B> request) {
        return request.header(
                HttpHeaders.AUTHORIZATION, "Bearer " + jwt.issueAccess(userId, Role.CUSTOMER).token());
    }

    private UUID user(String phone, String name) {
        User user = new User();
        user.setPhone(phone);
        user.setName(name);
        return users.save(user).getId();
    }
}
