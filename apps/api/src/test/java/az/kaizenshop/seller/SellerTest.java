package az.kaizenshop.seller;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.order.OrderTest;
import az.kaizenshop.security.Role;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

abstract class SellerTest extends OrderTest {

    protected static final String SELLERS = "/admin/sellers";
    protected static final String PRODUCTS = "/seller/products";
    protected static final String SOLD = "/seller/orders";
    protected static final String IMAGES = "/seller/media/images";

    protected record Shop(UUID id, UUID owner, String token) {
    }

    protected Shop shop(String name, int number) throws Exception {
        JsonNode created = create(SELLERS, Map.of("phone", "+99455%07d".formatted(number), "name", name));
        UUID owner = UUID.fromString(created.at("/owner/id").asString());
        return new Shop(id(created), owner, "Bearer " + accessToken(owner, Role.SELLER));
    }

    protected static MockHttpServletRequestBuilder by(Shop shop, MockHttpServletRequestBuilder request) {
        return request.header(HttpHeaders.AUTHORIZATION, shop.token());
    }

    protected Product stocked(Shop shop, String slug, Category category, int stock) {
        return product(slug, category, null, product -> {
            product.setSellerId(shop.id());
            variant(product, "", "10.00", stock);
        });
    }

    protected static UUID variantOf(Product product) {
        return product.getVariants().getFirst().getId();
    }

    protected String sellerOf(String table, UUID id) {
        return jdbc.queryForObject("select seller_id from " + table + " where id = ?", String.class, id);
    }

    @SafeVarargs
    protected static Map<String, Object> content(Category category, String name, Map<String, Object>... variants) {
        Map<String, Object> content = new HashMap<>();
        content.put("name", Map.of("az", name));
        content.put("categoryId", category.getId());
        content.put("variants", new ArrayList<>(List.of(variants)));
        return content;
    }

    protected static Map<String, Object> option(UUID id, String sku, String price, int stock) {
        Map<String, Object> option = new HashMap<>();
        option.put("id", id);
        option.put("sku", sku);
        option.put("price", price);
        option.put("stock", stock);
        return option;
    }
}
