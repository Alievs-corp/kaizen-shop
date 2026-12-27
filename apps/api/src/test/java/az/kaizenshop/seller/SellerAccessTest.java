package az.kaizenshop.seller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import az.kaizenshop.catalog.Product;
import az.kaizenshop.security.Role;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;
import tools.jackson.databind.JsonNode;

class SellerAccessTest extends SellerTest {

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping mappings;

    @Test
    void tellsASellerWhichShopTheyRun() throws Exception {
        Shop shop = shop("Ronin", 1);

        JsonNode me = data(by(shop, get("/seller/me")), 200);

        assertThat(me.propertyNames()).containsExactly("id", "name", "slug");
        assertThat(id(me)).isEqualTo(shop.id());
    }

    @Test
    void everyEndpointIsForActiveSellersOnly() throws Exception {
        Shop shop = shop("Ronin", 1);
        Product product = stocked(shop, "katana", category("figures", null), 3);
        long endpoints = mappings.getHandlerMethods().keySet().stream()
                .filter(mapping -> mapping.getPatternValues().stream().anyMatch(path -> path.startsWith("/seller")))
                .count();
        assertThat(requests(product.getId())).hasSize((int) endpoints);

        for (Role role : List.of(Role.CUSTOMER, Role.STAFF, Role.ADMIN, Role.SELLER)) {
            refused("Bearer " + accessToken(UUID.randomUUID(), role), product, 403);
        }
        jdbc.update("update seller set status = 'INACTIVE'");
        refused(shop.token(), product, 403);
        jdbc.update("update seller set status = 'PENDING'");
        refused(shop.token(), product, 403);
        jdbc.update("update seller set status = 'ACTIVE'");
        jdbc.update("update users set status = 'BLOCKED' where id = ?", shop.owner());
        refused(shop.token(), product, 401);
        for (AbstractMockHttpServletRequestBuilder<?> request : requests(product.getId())) {
            data(request, 401);
        }
        assertThat(count("products")).isEqualTo(1);
        assertThat(stock(variantOf(product))).isEqualTo(3);
    }

    private void refused(String token, Product product, int status) throws Exception {
        for (AbstractMockHttpServletRequestBuilder<?> request : requests(product.getId())) {
            data(request.header(HttpHeaders.AUTHORIZATION, token), status);
        }
    }

    private List<AbstractMockHttpServletRequestBuilder<?>> requests(UUID product) {
        return List.of(
                get("/seller/me"),
                get(PRODUCTS),
                get(PRODUCTS + "/" + product),
                body(post(PRODUCTS), Map.of()),
                body(put(PRODUCTS + "/" + product), Map.of()),
                body(patch(PRODUCTS + "/" + product + "/stock"), Map.of()),
                multipart(IMAGES).file(new MockMultipartFile("file", new byte[] {1})),
                get(SOLD),
                get("/seller/account"),
                get("/seller/entries"),
                get("/seller/statistics"));
    }
}
