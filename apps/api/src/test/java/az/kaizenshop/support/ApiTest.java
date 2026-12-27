package az.kaizenshop.support;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.CategoryRepository;
import az.kaizenshop.catalog.Franchise;
import az.kaizenshop.catalog.FranchiseRepository;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductRepository;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.catalog.ProductVariant;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import az.kaizenshop.security.JwtService;
import az.kaizenshop.security.Permission;
import az.kaizenshop.security.Role;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Consumer;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(ApiTestBeans.class)
public abstract class ApiTest {

    private static final List<String> TABLES = List.of(
            "audit_logs",
            "order_outcomes",
            "bonus_entries",
            "bonus_accounts",
            "loyalty_rank_rules",
            "loyalty_rules",
            "campaign_targets",
            "campaigns",
            "promo_redemptions",
            "promo_codes",
            "gift_certificate_entries",
            "gift_certificates",
            "referrals",
            "referral_codes",
            "support_messages",
            "support_conversations",
            "faq_entries",
            "event_registrations",
            "activity_events",
            "giveaway_draws",
            "giveaway_entries",
            "giveaways",
            "quest_submissions",
            "quests",
            "news_posts",
            "notifications",
            "seller_entries",
            "seller_sales",
            "commission_category_rates",
            "commission_rules",
            "payment_refund_items",
            "payment_refunds",
            "payments",
            "certificate_purchases",
            "certificate_sale_amounts",
            "certificate_sale_rules",
            "order_events",
            "order_lines",
            "orders",
            "delivery_zones",
            "mystery_box_sale_items",
            "mystery_box_sales",
            "mystery_box_pool",
            "mystery_boxes",
            "broadcast_deliveries",
            "broadcasts",
            "notification_preferences",
            "stock_alerts",
            "product_request_votes",
            "product_requests",
            "review_photos",
            "reviews",
            "favourites",
            "product_images",
            "product_attributes",
            "product_variants",
            "products",
            "categories",
            "franchises",
            "seller",
            "branches",
            "store_settings",
            "addresses",
            "user_permissions",
            "user_sessions",
            "users");

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected JsonMapper json;

    @Autowired
    protected JdbcTemplate jdbc;

    @Autowired
    protected InMemoryCacheStore cache;

    @Autowired
    protected RecordingOtpSender otpSender;

    @Autowired
    protected RecordingSmsSender smsSender;

    @Autowired
    protected RecordingMediaStorage mediaStorage;

    @Autowired
    protected FakePaymentProvider provider;

    @Autowired
    protected JwtService jwt;

    @Autowired
    protected CategoryRepository categoryRepository;

    @Autowired
    protected FranchiseRepository franchiseRepository;

    @Autowired
    protected ProductRepository productRepository;

    @BeforeEach
    void cleanState() {
        jdbc.update("update categories set parent_id = null");
        TABLES.forEach(table -> jdbc.update("delete from " + table));
        cache.clear();
        otpSender.clear();
        smsSender.clear();
        mediaStorage.clear();
        provider.clear();
    }

    protected String accessToken(UUID userId, Role role) {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        jdbc.update(
                "insert into users (id, phone, role, status, locale, created_at, updated_at) "
                        + "select ?, ?, ?, 'ACTIVE', 'az', ?, ? where not exists (select 1 from users where id = ?)",
                userId,
                "+9" + ThreadLocalRandom.current().nextLong(1_000_000_000_000L, 9_999_999_999_999L),
                role.name(),
                now,
                now,
                userId);
        if (role == Role.STAFF) {
            for (Permission permission : Permission.values()) {
                jdbc.update(
                        "insert into user_permissions (user_id, permission) values (?, ?) on conflict do nothing",
                        userId,
                        permission.name());
            }
        }
        return jwt.issueAccess(userId, session(userId)).token();
    }

    protected UUID session(UUID userId) {
        UUID id = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        jdbc.update(
                "insert into user_sessions (id, user_id, refresh_id, last_used_at, expires_at, created_at, updated_at) "
                        + "values (?, ?, ?, ?, ?, ?, ?)",
                id,
                userId,
                UUID.randomUUID(),
                now,
                now.plusDays(1),
                now,
                now);
        return id;
    }

    protected String bearer(Role role) {
        return "Bearer " + accessToken(UUID.randomUUID(), role);
    }

    protected <B extends AbstractMockHttpServletRequestBuilder<B>> B as(Role role, AbstractMockHttpServletRequestBuilder<B> request) {
        return request.header(HttpHeaders.AUTHORIZATION, bearer(role));
    }

    protected MockHttpServletRequestBuilder body(MockHttpServletRequestBuilder request, Object content) {
        return request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(content));
    }

    protected Category category(String slug, Category parent) {
        Category category = new Category();
        category.setSlug(slug);
        category.setName(LocalizedText.of(slug + " az", slug + " ru", slug + " en"));
        category.setParent(parent);
        return categoryRepository.save(category);
    }

    protected Franchise franchise(String slug) {
        Franchise franchise = new Franchise();
        franchise.setSlug(slug);
        franchise.setName(LocalizedText.of(slug + " az", slug + " ru", slug + " en"));
        return franchiseRepository.save(franchise);
    }

    protected Product product(String slug, Category category, Franchise franchise, Consumer<Product> setup) {
        Product product = new Product();
        product.setSlug(slug);
        product.setCategory(category);
        product.setFranchise(franchise);
        product.setName(LocalizedText.of(slug + " az", slug + " ru", slug + " en"));
        product.setDescription(LocalizedText.of("Təsvir", "Описание", "Description"));
        product.setStatus(ProductStatus.ACTIVE);
        setup.accept(product);
        return productRepository.save(product);
    }

    protected static ProductVariant variant(Product product, String size, String price, int stock) {
        ProductVariant variant = new ProductVariant();
        variant.setSku(product.getSlug() + "-" + (size.isEmpty() ? "one" : size));
        variant.setName(LocalizedText.same(size));
        variant.setPrice(Money.of(price));
        variant.setStock(stock);
        product.addVariant(variant);
        return variant;
    }

    protected void createdAt(Product product, String instant) {
        jdbc.update(
                "update products set created_at = ? where id = ?",
                Instant.parse(instant).atOffset(ZoneOffset.UTC),
                product.getId());
    }

    protected long count(String table) {
        Long total = jdbc.queryForObject("select count(*) from " + table, Long.class);
        return total == null ? 0 : total;
    }
}
