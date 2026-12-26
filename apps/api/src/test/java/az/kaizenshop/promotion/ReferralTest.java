package az.kaizenshop.promotion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

import az.kaizenshop.loyalty.LoyaltyService;
import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class ReferralTest extends PromotionTest {

    private static final BigDecimal PAID = new BigDecimal("40.00");

    @Autowired
    private LoyaltyService loyalty;

    @BeforeEach
    void rewards() throws Exception {
        data(
                as(
                        Role.ADMIN,
                        body(
                                put("/admin/loyalty/rules"),
                                Map.of(
                                        "active", true,
                                        "earnPercent", "0",
                                        "maxSpendPercent", "0",
                                        "minSpendTotal", "0",
                                        "referrerBonus", "7",
                                        "refereeBonus", "3",
                                        "ranks", List.of()))),
                200);
    }

    @Test
    void bothAreRewardedOnceForTheFirstPurchase() throws Exception {
        User referrer = customer(1);
        User referee = customer(2);
        assertThat(accept(referee, codeOf(referrer).toLowerCase(Locale.ROOT))).isEqualTo(200);
        UUID order = UUID.randomUUID();

        together(Collections.nCopies(6, () -> statusOf(() -> loyalty.purchaseCompleted(referee.getId(), order, PAID))));
        loyalty.purchaseCompleted(referee.getId(), UUID.randomUUID(), PAID);

        assertThat(balance(referrer)).isEqualTo("7.00");
        assertThat(balance(referee)).isEqualTo("3.00");
        mvc.perform(by(referrer, get("/me/referral")))
                .andExpect(jsonPath("$.data.invited").value(1))
                .andExpect(jsonPath("$.data.rewarded").value(1))
                .andExpect(jsonPath("$.data.referrerBonus").value("7.00"));
    }

    @Test
    void aFullRefundTakesTheRewardBack() throws Exception {
        User referrer = customer(1);
        User referee = customer(2);
        accept(referee, codeOf(referrer));
        UUID order = UUID.randomUUID();
        loyalty.purchaseCompleted(referee.getId(), order, PAID);

        loyalty.purchaseRefunded(order, UUID.randomUUID(), BigDecimal.TEN);
        assertThat(balance(referrer)).isEqualTo("7.00");
        loyalty.purchaseRefunded(order, UUID.randomUUID(), new BigDecimal("30"));

        assertThat(balance(referrer)).isEqualTo("0.00");
        assertThat(balance(referee)).isEqualTo("0.00");
        mvc.perform(by(referrer, get("/me/referral")))
                .andExpect(jsonPath("$.data.invited").value(1))
                .andExpect(jsonPath("$.data.rewarded").value(0));
    }

    @Test
    void aFreeOrderIsNotAFirstPurchase() throws Exception {
        User referrer = customer(1);
        User referee = customer(2);
        loyalty.purchaseCompleted(referee.getId(), UUID.randomUUID(), BigDecimal.ZERO);
        assertThat(accept(referee, codeOf(referrer))).isEqualTo(200);
        loyalty.purchaseCompleted(referee.getId(), UUID.randomUUID(), BigDecimal.ZERO);
        assertThat(balance(referrer)).isEqualTo("0.00");
        assertThat(balance(referee)).isEqualTo("0.00");

        loyalty.purchaseCompleted(referee.getId(), UUID.randomUUID(), new BigDecimal("0.01"));
        assertThat(balance(referrer)).isEqualTo("7.00");
        assertThat(balance(referee)).isEqualTo("3.00");
    }

    @Test
    void twoCustomersCannotInviteEachOtherAtTheSameMoment() throws Exception {
        User first = customer(1);
        User second = customer(2);
        String firstCode = codeOf(first);
        String secondCode = codeOf(second);

        List<Integer> results =
                together(List.of(() -> accept(first, secondCode), () -> accept(second, firstCode)));

        assertThat(results).containsExactlyInAnyOrder(200, 409);
        assertThat(count("referrals")).isEqualTo(1);
    }

    @Test
    void codesThatCannotBeUsedAreRefused() throws Exception {
        User first = customer(1);
        User second = customer(2);
        User buyer = customer(3);
        assertThat(accept(first, codeOf(first))).isEqualTo(400);
        assertThat(accept(first, "NOSUCHCODE")).isEqualTo(400);
        assertThat(accept(second, codeOf(first))).isEqualTo(200);
        assertThat(accept(second, codeOf(buyer))).isEqualTo(409);
        assertThat(accept(first, codeOf(second))).isEqualTo(409);
        loyalty.purchaseCompleted(buyer.getId(), UUID.randomUUID(), PAID);
        assertThat(accept(buyer, codeOf(first))).isEqualTo(409);
        assertThat(count("referrals")).isEqualTo(1);
    }

    @Test
    void aCustomerKeepsOneCode() throws Exception {
        User user = customer(1);
        List<Integer> results = together(Collections.nCopies(
                6,
                () -> mvc.perform(by(user, get("/me/referral")))
                        .andReturn()
                        .getResponse()
                        .getStatus()));
        assertThat(results).containsOnly(200);
        assertThat(count("referral_codes")).isEqualTo(1);
        assertThat(codeOf(user)).isEqualTo(codeOf(user));
    }

    private String codeOf(User user) throws Exception {
        return data(by(user, get("/me/referral")), 200).get("code").asString();
    }

    private int accept(User user, String code) throws Exception {
        return mvc.perform(by(user, body(post("/me/referral"), Map.of("code", code))))
                .andReturn()
                .getResponse()
                .getStatus();
    }

    private String balance(User user) {
        return loyalty.standing(user.getId()).balance().toPlainString();
    }
}
