package az.kaizenshop.review;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Product;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserRepository;
import com.sksamuel.scrimage.ImmutableImage;
import com.sksamuel.scrimage.webp.WebpWriter;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class ReviewApiTest extends ApiTest {

    private static final String REVIEWS = "/products/statue/reviews";

    @Autowired
    private UserRepository users;

    @MockitoBean
    private PurchaseHistory purchases;

    private UUID aylin;
    private UUID murad;
    private Product statue;

    @BeforeEach
    void seed() {
        aylin = user("+994501112233", "Aylin Məmmədova");
        murad = user("+994501112244", null);
        statue = product("statue", category("figures", null), null, p -> variant(p, "", "10.00", 1));
    }

    @Test
    void productListsCountApprovedReviewsOnly() throws Exception {
        UUID first = review(aylin, 5);
        UUID second = review(murad, 2);
        rating(0, 0);
        mvc.perform(get(REVIEWS)).andExpect(jsonPath("$.data.totalElements").value(0));

        moderate(first, "APPROVED", 1, 200);
        rating(5.0, 1);
        moderate(second, "APPROVED", 1, 200);
        rating(3.5, 2);
        moderate(second, "REJECTED", 1, 200);
        rating(5.0, 1);

        mvc.perform(by(aylin, body(put("/reviews/" + first), Map.of("rating", 1)))).andExpect(status().isOk());
        rating(0, 0);
        moderate(first, "APPROVED", 2, 200);
        rating(1.0, 1);
        mvc.perform(by(aylin, delete("/reviews/" + first))).andExpect(status().isOk());
        rating(0, 0);
    }

    @Test
    void savingAProductKeepsItsRating() throws Exception {
        moderate(review(aylin, 4), "APPROVED", 1, 200);
        Map<String, Object> change =
                Map.of("productIds", List.of(statue.getId()), "stock", Map.of("mode", "SET", "value", 9));
        mvc.perform(as(Role.STAFF, body(post("/admin/products/bulk"), change))).andExpect(status().isOk());
        rating(4.0, 1);
    }

    @Test
    void anAccountReviewsAProductOnceAndTheStoreOnce() throws Exception {
        review(aylin, 5);
        mvc.perform(by(aylin, body(post(REVIEWS), Map.of("rating", 4)))).andExpect(status().isConflict());
        UUID store = create(aylin, body(post("/reviews/store"), Map.of("rating", 4)));
        mvc.perform(by(aylin, body(post("/reviews/store"), Map.of("rating", 4)))).andExpect(status().isConflict());

        mvc.perform(get("/reviews/store/rating")).andExpect(jsonPath("$.data.ratingCount").value(0));
        moderate(store, "APPROVED", 1, 200);
        mvc.perform(get("/reviews/store/rating"))
                .andExpect(jsonPath("$.data.rating").value(4.0))
                .andExpect(jsonPath("$.data.ratingCount").value(1));
        mvc.perform(get("/reviews/store")).andExpect(jsonPath("$.data.totalElements").value(1));
        rating(0, 0);
        mvc.perform(by(aylin, get("/reviews/mine"))).andExpect(jsonPath("$.data.totalElements").value(2));
    }

    @Test
    void anAccountWritesAFewReviewsADay() throws Exception {
        for (int i = 0; i < ReviewService.MAX_REVIEWS_PER_DAY; i++) {
            product("item-" + i, statue.getCategory(), null, p -> variant(p, "", "10.00", 1));
            create(aylin, body(post("/products/item-" + i + "/reviews"), Map.of("rating", 5)));
        }
        mvc.perform(by(aylin, body(post(REVIEWS), Map.of("rating", 5)))).andExpect(status().isTooManyRequests());
        review(murad, 5);
    }

    @Test
    void validatesReviewsAndNeedsAnAccount() throws Exception {
        mvc.perform(body(post(REVIEWS), Map.of("rating", 5))).andExpect(status().isUnauthorized());
        mvc.perform(get("/reviews/mine")).andExpect(status().isUnauthorized());
        for (Map<String, Object> invalid : List.<Map<String, Object>>of(
                Map.of(),
                Map.of("rating", 0),
                Map.of("rating", 6),
                Map.of("rating", 5, "text", "x".repeat(2001)))) {
            mvc.perform(by(aylin, body(post(REVIEWS), invalid))).andExpect(status().isBadRequest());
        }
        mvc.perform(by(aylin, body(post("/products/missing/reviews"), Map.of("rating", 5))))
                .andExpect(status().isNotFound());
        assertThat(count("reviews")).isZero();
    }

    @Test
    void marksVerifiedPurchasesAndShortensNames() throws Exception {
        when(purchases.hasBought(aylin, statue.getId())).thenReturn(true);
        moderate(review(aylin, 5), "APPROVED", 1, 200);
        moderate(review(murad, 1), "APPROVED", 1, 200);
        mvc.perform(get(REVIEWS + "?sort=rating_desc"))
                .andExpect(jsonPath("$.data.content[0].verifiedPurchase").value(true))
                .andExpect(jsonPath("$.data.content[0].authorName").value("Aylin M."))
                .andExpect(jsonPath("$.data.content[1].verifiedPurchase").value(false))
                .andExpect(jsonPath("$.data.content[1].authorName").doesNotExist());
    }

    @Test
    void onlyTheAuthorChangesAReview() throws Exception {
        UUID id = review(aylin, 5);
        mvc.perform(by(murad, body(put("/reviews/" + id), Map.of("rating", 1)))).andExpect(status().isNotFound());
        mvc.perform(by(murad, delete("/reviews/" + id))).andExpect(status().isNotFound());
        assertThat(count("reviews")).isEqualTo(1);
    }

    @Test
    void staffCannotApproveTextTheyHaveNotSeen() throws Exception {
        UUID id = review(aylin, 5);
        mvc.perform(by(aylin, body(put("/reviews/" + id), Map.of("rating", 5, "text", "Yeni")))).andExpect(status().isOk());
        moderate(id, "APPROVED", 1, 409);
        moderate(id, "PENDING", 2, 400);
        moderate(id, "APPROVED", 2, 200);
    }

    @Test
    void staffFilterTheQueueAndReply() throws Exception {
        UUID id = create(aylin, body(post(REVIEWS), Map.of("rating", 5, "text", "Çox gözəl Əjdaha")));
        create(murad, body(post("/reviews/store"), Map.of("rating", 2)));
        mvc.perform(as(Role.STAFF, get("/admin/reviews").param("q", "ejdaha").param("status", "PENDING")))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].product.slug").value("statue"))
                .andExpect(jsonPath("$.data.content[0].authorName").value("Aylin Məmmədova"));
        mvc.perform(as(Role.STAFF, get("/admin/reviews?target=STORE&rating=2")))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].target").value("STORE"));

        mvc.perform(as(Role.STAFF, body(put("/admin/reviews/" + id + "/reply"), Map.of("text", " "))))
                .andExpect(status().isBadRequest());
        mvc.perform(as(Role.STAFF, body(put("/admin/reviews/" + id + "/reply"), Map.of("text", "Təşəkkürlər"))))
                .andExpect(status().isOk());
        moderate(id, "APPROVED", 1, 200);
        mvc.perform(get(REVIEWS)).andExpect(jsonPath("$.data.content[0].reply.text").value("Təşəkkürlər"));
        mvc.perform(as(Role.STAFF, delete("/admin/reviews/" + id + "/reply"))).andExpect(status().isOk());
        mvc.perform(get(REVIEWS)).andExpect(jsonPath("$.data.content[0].reply").doesNotExist());
        assertThat(count("audit_logs")).isEqualTo(3);
    }

    @Test
    void photosBelongToTheirUploaderAndOneReview() throws Exception {
        UUID first = photo(aylin);
        UUID second = photo(aylin);
        mvc.perform(by(murad, body(post(REVIEWS), Map.of("rating", 5, "photoIds", List.of(first)))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.photoIds").exists());
        assertThat(count("reviews")).isZero();

        UUID id = create(aylin, body(post(REVIEWS), Map.of("rating", 5, "photoIds", List.of(second, first))));
        mvc.perform(by(aylin, get("/reviews/mine")))
                .andExpect(jsonPath("$.data.content[0].photos[0].id").value(second.toString()));
        mvc.perform(by(aylin, body(post("/reviews/store"), Map.of("rating", 5, "photoIds", List.of(first)))))
                .andExpect(status().isBadRequest());
        List<UUID> tooMany = Stream.generate(UUID::randomUUID).limit(6).toList();
        mvc.perform(by(aylin, body(put("/reviews/" + id), Map.of("rating", 5, "photoIds", tooMany))))
                .andExpect(status().isBadRequest());

        mvc.perform(by(aylin, body(put("/reviews/" + id), Map.of("rating", 5, "photoIds", List.of(first)))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.photos.length()").value(1));
        moderate(id, "APPROVED", 2, 200);
        mvc.perform(get(REVIEWS)).andExpect(jsonPath("$.data.content[0].photos.length()").value(1));
        mvc.perform(by(aylin, delete("/reviews/" + id))).andExpect(status().isOk());
        assertThat(count("review_photos")).isZero();
    }

    @Test
    void anAccountUploadsAFewPhotosADay() throws Exception {
        for (int i = 0; i < ReviewPhotos.MAX_UPLOADS_PER_DAY; i++) {
            photo(aylin);
        }
        mvc.perform(by(aylin, multipart("/reviews/photos").file(file()))).andExpect(status().isTooManyRequests());
        mvc.perform(multipart("/reviews/photos").file(file())).andExpect(status().isUnauthorized());
    }

    private UUID review(UUID userId, int rating) throws Exception {
        return create(userId, body(post(REVIEWS), Map.of("rating", rating)));
    }

    private void moderate(UUID id, String status, int revision, int expected) throws Exception {
        mvc.perform(as(
                        Role.STAFF,
                        body(patch("/admin/reviews/" + id + "/status"), Map.of("status", status, "revision", revision))))
                .andExpect(status().is(expected));
    }

    private void rating(double rating, int count) throws Exception {
        mvc.perform(get("/products"))
                .andExpect(jsonPath("$.data.content[0].rating").value(rating))
                .andExpect(jsonPath("$.data.content[0].ratingCount").value(count));
    }

    private UUID photo(UUID userId) throws Exception {
        String response = mvc.perform(by(userId, multipart("/reviews/photos").file(file())))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return UUID.fromString(json.readTree(response).get("data").get("id").asString());
    }

    private static MockMultipartFile file() throws Exception {
        return new MockMultipartFile(
                "file", "photo.webp", "image/webp", ImmutableImage.create(8, 8).bytes(WebpWriter.DEFAULT));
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
