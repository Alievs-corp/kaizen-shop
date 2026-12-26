package az.kaizenshop.loyalty;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.user.User;
import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class BonusLedgerTest extends LoyaltyTest {

    private static final BigDecimal HUNDRED = new BigDecimal("100.00");

    @Test
    void nothingIsEarnedOrSpentUntilTheRulesAreSet() throws Exception {
        User user = customer(1);
        loyalty.purchaseCompleted(user.getId(), UUID.randomUUID(), HUNDRED);

        assertThat(balance(user)).isEqualTo("0.00");
        assertThat(loyalty.standing(user.getId()).spentTotal()).isEqualByComparingTo("100");
        assertThat(loyalty.spendable(user.getId(), HUNDRED)).isEqualByComparingTo("0");
        mvc.perform(get("/loyalty"))
                .andExpect(jsonPath("$.data.active").value(false))
                .andExpect(jsonPath("$.data.earnPercent").value("0.00"))
                .andExpect(jsonPath("$.data.ranks.length()").value(4))
                .andExpect(jsonPath("$.data.ranks[1].threshold").isEmpty());
    }

    @Test
    void theRankBeforeThePurchaseDecidesTheRate() throws Exception {
        setRules(Map.of());
        User user = customer(1);

        loyalty.purchaseCompleted(user.getId(), UUID.randomUUID(), new BigDecimal("99.99"));
        assertThat(balance(user)).isEqualTo("5.00");
        assertThat(loyalty.standing(user.getId()).rank()).isEqualTo(Rank.KOHAI);
        assertThat(loyalty.standing(user.getId()).toNextRank()).isEqualByComparingTo("0.01");

        loyalty.purchaseCompleted(user.getId(), UUID.randomUUID(), new BigDecimal("0.01"));
        assertThat(loyalty.standing(user.getId()).rank()).isEqualTo(Rank.SENPAI);
        loyalty.purchaseCompleted(user.getId(), UUID.randomUUID(), HUNDRED);

        mvc.perform(by(user, get("/me/bonuses")))
                .andExpect(jsonPath("$.data.balance").value("12.00"))
                .andExpect(jsonPath("$.data.rank").value("SENPAI"))
                .andExpect(jsonPath("$.data.earnPercent").value("7.00"))
                .andExpect(jsonPath("$.data.nextRank").value("SENSEI"))
                .andExpect(jsonPath("$.data.toNextRank").value("300.00"));
    }

    @Test
    void aPurchaseCountsOnceEvenUnderConcurrency() throws Exception {
        setRules(Map.of());
        User user = customer(1);
        UUID order = UUID.randomUUID();

        List<Integer> results = together(Collections.nCopies(
                8, () -> statusOf(() -> loyalty.purchaseCompleted(user.getId(), order, HUNDRED))));

        assertThat(results).containsOnly(200);
        assertThat(balance(user)).isEqualTo("5.00");
        assertThat(count("bonus_entries")).isEqualTo(1);
        assertThat(statusOf(() -> loyalty.purchaseCompleted(user.getId(), order, BigDecimal.TEN))).isEqualTo(409);
        assertThat(statusOf(() -> loyalty.purchaseCompleted(customer(2).getId(), order, HUNDRED))).isEqualTo(409);
    }

    @Test
    void ordersPaidAtOnceNeverSpendMoreThanTheBalance() throws Exception {
        setRules(Map.of("maxSpendPercent", "100"));
        User user = customer(1);
        give(user, "25");

        List<Integer> results = together(Collections.nCopies(
                8,
                () -> statusOf(() -> loyalty.spend(user.getId(), UUID.randomUUID(), BigDecimal.TEN, HUNDRED))));

        assertThat(Collections.frequency(results, 200)).isEqualTo(2);
        assertThat(Collections.frequency(results, 409)).isEqualTo(6);
        assertThat(balance(user)).isEqualTo("5.00");
        assertTheLedgerAddsUp(user);
    }

    @Test
    void theShareOfAnOrderPaidWithBonusesIsLimited() throws Exception {
        setRules(Map.of("minSpendTotal", "20"));
        User user = customer(1);
        give(user, "50");

        assertThat(loyalty.spendable(user.getId(), new BigDecimal("33.35"))).isEqualByComparingTo("10.00");
        assertThat(loyalty.spendable(user.getId(), new BigDecimal("19.99"))).isEqualByComparingTo("0");
        assertThat(loyalty.spendable(user.getId(), new BigDecimal("1000"))).isEqualByComparingTo("50");
        assertThat(statusOf(() -> loyalty.spend(
                        user.getId(), UUID.randomUUID(), new BigDecimal("10.01"), new BigDecimal("33.35"))))
                .isEqualTo(409);
        assertThat(statusOf(() -> loyalty.spend(user.getId(), UUID.randomUUID(), new BigDecimal("-1"), HUNDRED)))
                .isEqualTo(400);
    }

    @Test
    void spentBonusesComeBackOnce() throws Exception {
        setRules(Map.of());
        User user = customer(1);
        give(user, "50");
        UUID order = UUID.randomUUID();
        loyalty.spend(user.getId(), order, BigDecimal.TEN, HUNDRED);
        loyalty.spend(user.getId(), order, BigDecimal.TEN, HUNDRED);
        assertThat(balance(user)).isEqualTo("40.00");

        together(Collections.nCopies(6, () -> statusOf(() -> loyalty.returnSpent(order))));
        loyalty.returnSpent(UUID.randomUUID());

        assertThat(balance(user)).isEqualTo("50.00");
        assertThat(statusOf(() -> loyalty.spend(user.getId(), order, BigDecimal.TEN, HUNDRED))).isEqualTo(409);
        assertTheLedgerAddsUp(user);
    }

    @Test
    void partialRefundsTakeBackExactlyWhatWasEarned() throws Exception {
        setRules(Map.of());
        User user = customer(1);
        UUID order = UUID.randomUUID();
        loyalty.purchaseCompleted(user.getId(), order, new BigDecimal("10.00"));
        assertThat(balance(user)).isEqualTo("0.50");
        BigDecimal third = new BigDecimal("3.33");
        UUID refund = UUID.randomUUID();

        loyalty.purchaseRefunded(order, refund, third);
        loyalty.purchaseRefunded(order, refund, third);
        assertThat(balance(user)).isEqualTo("0.33");
        assertThat(statusOf(() -> loyalty.purchaseRefunded(order, refund, BigDecimal.ONE))).isEqualTo(409);
        loyalty.purchaseRefunded(order, UUID.randomUUID(), third);
        assertThat(statusOf(() -> loyalty.purchaseRefunded(order, UUID.randomUUID(), new BigDecimal("3.35"))))
                .isEqualTo(409);
        loyalty.purchaseRefunded(order, UUID.randomUUID(), new BigDecimal("3.34"));

        assertThat(balance(user)).isEqualTo("0.00");
        assertThat(loyalty.standing(user.getId()).spentTotal()).isEqualByComparingTo("0");
        assertThat(statusOf(() -> loyalty.purchaseRefunded(UUID.randomUUID(), UUID.randomUUID(), third)))
                .isEqualTo(404);
        assertTheLedgerAddsUp(user);
    }

    @Test
    void aRefundAfterSpendingLeavesADebtThatBlocksSpending() throws Exception {
        setRules(Map.of("maxSpendPercent", "100"));
        User user = customer(1);
        UUID order = UUID.randomUUID();
        loyalty.purchaseCompleted(user.getId(), order, HUNDRED);
        loyalty.spend(user.getId(), UUID.randomUUID(), new BigDecimal("5"), HUNDRED);

        loyalty.purchaseRefunded(order, UUID.randomUUID(), HUNDRED);

        assertThat(balance(user)).isEqualTo("-5.00");
        assertThat(loyalty.spendable(user.getId(), HUNDRED)).isEqualByComparingTo("0");
        assertTheLedgerAddsUp(user);
    }

    @Test
    void customersReadOnlyTheirOwnHistory() throws Exception {
        setRules(Map.of());
        User user = customer(1);
        loyalty.purchaseCompleted(user.getId(), UUID.randomUUID(), HUNDRED);
        loyalty.spend(user.getId(), UUID.randomUUID(), BigDecimal.ONE, HUNDRED);

        mvc.perform(by(user, get("/me/bonuses/entries")))
                .andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.content[0].kind").value("SPEND"))
                .andExpect(jsonPath("$.data.content[0].amount").value("-1.00"))
                .andExpect(jsonPath("$.data.content[0].balanceAfter").value("4.00"));
        mvc.perform(by(customer(2), get("/me/bonuses/entries")))
                .andExpect(jsonPath("$.data.totalElements").value(0));
        mvc.perform(get("/me/bonuses")).andExpect(status().isUnauthorized());
    }

    private void assertTheLedgerAddsUp(User user) {
        BigDecimal sum = jdbc.queryForObject(
                "select sum(amount) from bonus_entries where user_id = ?", BigDecimal.class, user.getId());
        assertThat(sum).isEqualByComparingTo(balance(user));
    }
}
