package az.kaizenshop.wishlist;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class FavouriteApiTest extends ApiTest {

    @Autowired
    private UserRepository users;

    private Category figures;
    private UUID aylin;
    private UUID murad;

    @BeforeEach
    void seed() {
        figures = category("figures", null);
        aylin = user("+994501112233");
        murad = user("+994501112244");
    }

    @Test
    void needsASignedInShopper() throws Exception {
        UUID id = active("statue");
        for (MockHttpServletRequestBuilder request : List.of(
                get("/favourites"),
                put("/favourites/" + id),
                delete("/favourites/" + id),
                body(post("/favourites/merge"), Map.of("productIds", List.of(id))))) {
            mvc.perform(request).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void addsAndRemovesOnceForEachShopper() throws Exception {
        UUID statue = active("statue");
        UUID hoodie = active("hoodie");

        assertThat(call(aylin, put("/favourites/" + statue))).containsExactly(statue);
        assertThat(call(aylin, put("/favourites/" + statue))).containsExactly(statue);
        assertThat(call(aylin, put("/favourites/" + hoodie))).containsExactlyInAnyOrder(statue, hoodie);
        assertThat(call(murad, get("/favourites"))).isEmpty();

        assertThat(call(murad, delete("/favourites/" + statue))).isEmpty();
        assertThat(call(aylin, delete("/favourites/" + statue))).containsExactly(hoodie);
        assertThat(call(aylin, delete("/favourites/" + statue))).containsExactly(hoodie);
        assertThat(count("favourites")).isEqualTo(1);
    }

    @Test
    void refusesProductsThatAreNotOnSale() throws Exception {
        UUID draft = product("draft", figures, null, p -> {
            p.setStatus(ProductStatus.DRAFT);
            variant(p, "", "5.00", 1);
        }).getId();
        mvc.perform(by(aylin, put("/favourites/" + draft))).andExpect(status().isNotFound());
        mvc.perform(by(aylin, put("/favourites/" + UUID.randomUUID()))).andExpect(status().isNotFound());
        mvc.perform(by(aylin, put("/favourites/nope"))).andExpect(status().isBadRequest());
    }

    @Test
    void mergesTheGuestListInItsOwnOrder() throws Exception {
        UUID statue = active("statue");
        UUID hoodie = active("hoodie");
        UUID poster = active("poster");
        call(aylin, put("/favourites/" + statue));
        jdbc.update("update favourites set created_at = timestamp with time zone '2020-01-01 00:00:00+00'");

        List<UUID> guest = List.of(poster, UUID.randomUUID(), statue, hoodie, poster);
        assertThat(merge(guest)).containsExactly(poster, hoodie, statue);
        assertThat(merge(guest)).containsExactly(poster, hoodie, statue);
        assertThat(merge(List.of())).containsExactly(poster, hoodie, statue);
    }

    @Test
    void holdsAtMostOneHundred() throws Exception {
        List<UUID> many = IntStream.range(0, FavouriteService.MAX_FAVOURITES)
                .mapToObj(i -> active("item-" + i))
                .toList();
        UUID first = active("first");
        call(aylin, put("/favourites/" + first));

        assertThat(merge(many)).hasSize(FavouriteService.MAX_FAVOURITES).contains(first).doesNotContain(many.getLast());
        mvc.perform(by(aylin, put("/favourites/" + many.getLast()))).andExpect(status().isConflict());
        assertThat(call(aylin, put("/favourites/" + first))).hasSize(FavouriteService.MAX_FAVOURITES);

        List<UUID> tooMany = Stream.concat(many.stream(), Stream.of(first)).toList();
        mvc.perform(by(aylin, body(post("/favourites/merge"), Map.of("productIds", tooMany))))
                .andExpect(status().isBadRequest());
    }

    private List<UUID> merge(List<UUID> productIds) throws Exception {
        return call(aylin, body(post("/favourites/merge"), Map.of("productIds", productIds)));
    }

    private List<UUID> call(UUID userId, MockHttpServletRequestBuilder request) throws Exception {
        String response = mvc.perform(by(userId, request))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        List<UUID> ids = new ArrayList<>();
        json.readTree(response).get("data").forEach(node -> ids.add(UUID.fromString(node.asString())));
        return ids;
    }

    private MockHttpServletRequestBuilder by(UUID userId, MockHttpServletRequestBuilder request) {
        return request.header(
                HttpHeaders.AUTHORIZATION, "Bearer " + jwt.issueAccess(userId, Role.CUSTOMER).token());
    }

    private UUID active(String slug) {
        Product product = product(slug, figures, null, p -> variant(p, "", "10.00", 1));
        return product.getId();
    }

    private UUID user(String phone) {
        User user = new User();
        user.setPhone(phone);
        return users.save(user).getId();
    }
}
