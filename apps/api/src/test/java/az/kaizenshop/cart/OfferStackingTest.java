package az.kaizenshop.cart;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.cart.CartDtos.Offers;
import az.kaizenshop.cart.CartDtos.Quote;
import az.kaizenshop.cart.CartDtos.QuoteItem;
import az.kaizenshop.catalog.Category;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.loyalty.LoyaltyService;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.CustomerTest;
import az.kaizenshop.user.User;
import java.math.BigDecimal;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.JsonNode;

class OfferStackingTest extends CustomerTest {

    private static final String QUOTE = "/cart/quote";

    @Autowired
    private QuoteService quotes;

    @Autowired
    private OfferSettlement settlement;

    @Autowired
    private LoyaltyService loyalty;

    private User user;
    private UUID figure;
    private UUID manga;
    private String certificate;

    @BeforeEach
    void seed() throws Exception {
        user = customer(1);
        Category figures = category("figures", null);
        figure = product("figure", figures, null, p -> variant(p, "", "100.00", 10))
                .getVariants().getFirst().getId();
        manga = product("manga", category("books", null), null, p -> variant(p, "", "33.33", 10))
                .getVariants().getFirst().getId();
        create(
                "/admin/campaigns",
                Map.of(
                        "name", text("Figures"),
                        "discountType", "PERCENT",
                        "discountValue", "20",
                        "scope", "CATEGORY",
                        "targetIds", List.of(figures.getId()),
                        "startsAt", in(-1).toString(),
                        "endsAt", in(1).toString(),
                        "active", true));
        code("STACK", true);
        code("REGULAR", false);
        data(
                as(
                        Role.ADMIN,
                        body(
                                put("/admin/loyalty/rules"),
                                Map.of(
                                        "active", true,
                                        "earnPercent", "5",
                                        "maxSpendPercent", "30",
                                        "minSpendTotal", "0",
                                        "referrerBonus", "0",
                                        "refereeBonus", "0",
                                        "ranks", List.of()))),
                200);
        data(
                as(
                        Role.ADMIN,
                        body(
                                post("/admin/loyalty/accounts/" + user.getId() + "/adjustments"),
                                Map.of("requestId", UUID.randomUUID(), "amount", "100", "note", "Start"))),
                200);
        certificate = create("/admin/certificates", Map.of("requestId", UUID.randomUUID(), "amount", "50"))
                .get("code")
                .asString();
    }

    @Test
    void discountsApplyInAFixedOrder() throws Exception {
        JsonNode quote = data(by(user, body(post(QUOTE), request("STACK", "500", certificate))), 200);

        assertThat(quote.get("subtotal").asString()).isEqualTo("133.33");
        assertThat(quote.get("campaignDiscount").asString()).isEqualTo("20.00");
        assertThat(quote.at("/promo/discount").asString()).isEqualTo("11.33");
        assertThat(quote.at("/bonuses/balance").asString()).isEqualTo("100.00");
        assertThat(quote.at("/bonuses/available").asString()).isEqualTo("30.60");
        assertThat(quote.at("/bonuses/used").asString()).isEqualTo("30.60");
        assertThat(quote.at("/certificate/used").asString()).isEqualTo("50.00");
        assertThat(quote.get("total").asString()).isEqualTo("21.40");
        assertThat(quote.get("earns").asString()).isEqualTo("3.57");
    }

    @Test
    void aCodeForRegularPricesSkipsCampaignItems() throws Exception {
        JsonNode quote = data(body(post(QUOTE), request("REGULAR", null, null)), 200);

        assertThat(quote.at("/promo/discount").asString()).isEqualTo("3.33");
        assertThat(quote.get("total").asString()).isEqualTo("110.00");
        assertThat(quote.get("bonuses").isNull()).isTrue();
    }

    @Test
    void aRefusedCodeLeavesTheQuoteUsable() throws Exception {
        JsonNode quote = data(body(post(QUOTE), request("WRONG", "10", "AAAA")), 200);

        assertThat(quote.at("/promo/problem").asString()).isEqualTo("UNKNOWN");
        assertThat(quote.at("/certificate/problem").asString()).isEqualTo("UNKNOWN");
        assertThat(quote.get("total").asString()).isEqualTo("113.33");
    }

    @Test
    void anOrderTakesEveryOfferOnceAndGivesAllBack() {
        Offers offers = new Offers("STACK", new BigDecimal("10"), certificate);
        Quote quote = quotes.quote(items(), offers, user.getId());
        UUID order = UUID.randomUUID();

        settlement.commit(user.getId(), order, offers, quote);
        settlement.commit(user.getId(), order, offers, quote);
        assertThat(loyalty.standing(user.getId()).balance()).isEqualByComparingTo("90");
        assertThat(certificateBalance()).isEqualByComparingTo("0");
        assertThat(count("promo_redemptions")).isEqualTo(1);

        settlement.release(order);
        settlement.release(order);
        assertThat(loyalty.standing(user.getId()).balance()).isEqualByComparingTo("100");
        assertThat(certificateBalance()).isEqualByComparingTo("50");
        assertThat(jdbc.queryForObject("select sum(used_count) from promo_codes", Integer.class)).isZero();
    }

    @Test
    void aRefundGivesEveryPaymentBackInProportion() throws Exception {
        UUID order = order("30.60");
        assertThat(balance()).isEqualByComparingTo("72.97");
        UUID half = UUID.randomUUID();
        BigDecimal value = new BigDecimal("51.00");

        List<Integer> results = together(
                Collections.nCopies(5, () -> statusOf(() -> settlement.refund(order, half, value))));
        assertThat(results).containsOnly(200);
        OfferRefund split = new OfferRefund(new BigDecimal("15.30"), new BigDecimal("25.00"), new BigDecimal("10.70"));
        assertThat(settlement.refund(order, half, value)).isEqualTo(split);
        assertThat(certificateBalance()).isEqualByComparingTo("25");
        assertThat(balance()).isEqualByComparingTo("86.48");
        assertThat(statusOf(() -> settlement.refund(order, half, BigDecimal.TEN))).isEqualTo(409);
        assertThat(statusOf(() -> settlement.refund(order, UUID.randomUUID(), new BigDecimal("51.01")))).isEqualTo(409);

        assertThat(settlement.refund(order, UUID.randomUUID(), value)).isEqualTo(split);
        assertThat(certificateBalance()).isEqualByComparingTo("50");
        assertThat(balance()).isEqualByComparingTo("100");
        assertThat(statusOf(() -> settlement.release(order))).isEqualTo(409);
    }

    @Test
    void smallRefundsAddUpToTheWholeOrder() throws Exception {
        UUID order = order("30.60");
        BigDecimal left = new BigDecimal("102.00");
        BigDecimal money = BigDecimal.ZERO;
        while (left.signum() > 0) {
            BigDecimal value = left.min(new BigDecimal("3.33"));
            OfferRefund refund = settlement.refund(order, UUID.randomUUID(), value);
            assertThat(List.of(refund.bonuses(), refund.certificate(), refund.money()))
                    .allMatch(part -> part.signum() >= 0);
            assertThat(refund.bonuses().add(refund.certificate()).add(refund.money())).isEqualByComparingTo(value);
            money = money.add(refund.money());
            left = left.subtract(value);
        }
        assertThat(money).isEqualByComparingTo("21.40");
        assertThat(certificateBalance()).isEqualByComparingTo("50");
        assertThat(balance()).isEqualByComparingTo("100");
    }

    @Test
    void anOrderIsEitherCompletedOrReleased() throws Exception {
        for (int round = 0; round < 6; round++) {
            Offers offers = new Offers(null, null, certificate);
            Quote quote = quotes.quote(items(), offers, user.getId());
            UUID order = UUID.randomUUID();
            settlement.commit(user.getId(), order, offers, quote);

            List<Integer> results = together(List.of(
                    () -> statusOf(() -> loyalty.purchaseCompleted(user.getId(), order, quote.paid())),
                    () -> statusOf(() -> settlement.release(order))));

            assertThat(results).containsExactlyInAnyOrder(200, 409);
            boolean completed = results.getFirst() == 200;
            assertThat(certificateBalance()).isEqualByComparingTo(completed ? "0" : "50");
            if (completed) {
                OfferRefund refund = settlement.refund(order, UUID.randomUUID(), quote.paid());
                assertThat(refund.certificate()).isEqualByComparingTo("50");
                assertThat(refund.money()).isEqualByComparingTo(quote.total());
            }
        }
        UUID released = UUID.randomUUID();
        settlement.release(released);
        assertThat(statusOf(() -> loyalty.purchaseCompleted(user.getId(), released, BigDecimal.TEN))).isEqualTo(409);
    }

    @Test
    void differentRefundsAtOnceNeverExceedTheOrder() throws Exception {
        UUID order = order("30.60");

        List<Integer> results = together(Collections.nCopies(
                5, () -> statusOf(() -> settlement.refund(order, UUID.randomUUID(), new BigDecimal("34.00")))));

        assertThat(Collections.frequency(results, 200)).isEqualTo(3);
        assertThat(Collections.frequency(results, 409)).isEqualTo(2);
        assertThat(certificateBalance()).isEqualByComparingTo("50");
        assertThat(balance()).isEqualByComparingTo("100");
    }

    @Test
    void ordersWithoutACardPaymentAreRefunded() {
        Offers offers = new Offers(null, null, certificate);
        Quote quote = quotes.quote(List.of(new QuoteItem(manga, 1)), offers, user.getId());
        UUID order = UUID.randomUUID();
        settlement.commit(user.getId(), order, offers, quote);
        loyalty.purchaseCompleted(user.getId(), order, quote.paid());
        jdbc.update("update gift_certificates set expires_at = ?", in(-1).atOffset(ZoneOffset.UTC));

        OfferRefund refund = settlement.refund(order, UUID.randomUUID(), quote.paid());

        assertThat(refund.money()).isEqualByComparingTo("0");
        assertThat(certificateBalance()).isEqualByComparingTo("50");
        assertThat(jdbc.queryForObject(
                        "select count(*) from gift_certificates where expires_at > ?",
                        Integer.class,
                        in(29 * 24).atOffset(ZoneOffset.UTC)))
                .isEqualTo(1);

        UUID bonusOnly = UUID.randomUUID();
        jdbc.update("update loyalty_rules set max_spend_percent = 100");
        loyalty.spend(user.getId(), bonusOnly, BigDecimal.TEN, BigDecimal.TEN);
        loyalty.purchaseCompleted(user.getId(), bonusOnly, BigDecimal.ZERO);
        assertThat(settlement.refund(bonusOnly, UUID.randomUUID(), BigDecimal.TEN).bonuses())
                .isEqualByComparingTo("10");
        assertThat(balance()).isEqualByComparingTo("100");
    }

    @Test
    void amountsBelowOneQepikAreRefused() {
        UUID order = order("30.60");
        assertThat(statusOf(() -> settlement.refund(order, UUID.randomUUID(), new BigDecimal("10.005"))))
                .isEqualTo(400);
        assertThat(statusOf(() -> loyalty.purchaseCompleted(
                        user.getId(), UUID.randomUUID(), new BigDecimal("10.005"))))
                .isEqualTo(400);
    }

    @Test
    void whenOneOfferFailsNoneIsTaken() {
        Offers offers = new Offers("STACK", new BigDecimal("10"), certificate);
        Quote quote = quotes.quote(items(), offers, user.getId());
        jdbc.update("update gift_certificates set active = false");

        assertThatThrownBy(() -> settlement.commit(user.getId(), UUID.randomUUID(), offers, quote))
                .isInstanceOf(ApiException.class);

        assertThat(loyalty.standing(user.getId()).balance()).isEqualByComparingTo("100");
        assertThat(count("promo_redemptions")).isZero();
        assertThat(jdbc.queryForObject("select sum(used_count) from promo_codes", Integer.class)).isZero();
    }

    @Test
    void guessingCodesIsLimited() throws Exception {
        for (int attempt = 0; attempt < 60; attempt++) {
            data(by(user, body(post(QUOTE), request("GUESS", null, null))), 200);
        }
        mvc.perform(by(user, body(post(QUOTE), request("GUESS", null, null)))).andExpect(status().isTooManyRequests());
        data(by(user, body(post(QUOTE), request(null, null, null))), 200);
    }

    @Test
    void impossibleBonusAmountsAreRejected() throws Exception {
        mvc.perform(by(user, body(post(QUOTE), request(null, "-1", null)))).andExpect(status().isBadRequest());
        mvc.perform(by(user, body(post(QUOTE), request(null, "1.001", null)))).andExpect(status().isBadRequest());
    }

    private void code(String code, boolean withCampaigns) throws Exception {
        create(
                "/admin/promo-codes",
                Map.of(
                        "code", code,
                        "discountType", "PERCENT",
                        "discountValue", "10",
                        "minTotal", "0",
                        "withCampaigns", withCampaigns,
                        "startsAt", in(-1).toString(),
                        "active", true));
    }

    private List<QuoteItem> items() {
        return List.of(new QuoteItem(figure, 1), new QuoteItem(manga, 1));
    }

    private Map<String, Object> request(String promoCode, String bonuses, String certificateCode) {
        Map<String, Object> request = new HashMap<>();
        request.put("items", items());
        request.put("promoCode", promoCode);
        request.put("bonuses", bonuses);
        request.put("certificateCode", certificateCode);
        return request;
    }

    private UUID order(String bonuses) {
        Offers offers = new Offers("STACK", new BigDecimal(bonuses), certificate);
        Quote quote = quotes.quote(items(), offers, user.getId());
        UUID order = UUID.randomUUID();
        settlement.commit(user.getId(), order, offers, quote);
        loyalty.purchaseCompleted(user.getId(), order, quote.paid());
        return order;
    }

    private BigDecimal balance() {
        return loyalty.standing(user.getId()).balance();
    }

    private BigDecimal certificateBalance() {
        return jdbc.queryForObject("select balance from gift_certificates", BigDecimal.class);
    }
}
