package az.kaizenshop.loyalty;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AdminLoyaltyTest extends LoyaltyTest {

    @Test
    void rulesAreSavedReplacedAndAudited() throws Exception {
        setRules(Map.of());
        setRules(Map.of("earnPercent", "3.5", "ranks", List.of(rank("SHOGUN", "2000", "10"))));

        mvc.perform(as(Role.STAFF, get(RULES)))
                .andExpect(jsonPath("$.data.earnPercent").value("3.50"))
                .andExpect(jsonPath("$.data.ranks[1].threshold").isEmpty())
                .andExpect(jsonPath("$.data.ranks[3].rank").value("SHOGUN"))
                .andExpect(jsonPath("$.data.ranks[3].threshold").value("2000.00"));
        setRules(Map.of());
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action = 'LOYALTY_RULES_UPDATE'", Integer.class))
                .isEqualTo(3);
    }

    @Test
    void brokenRulesAreRejected() throws Exception {
        for (Map<String, Object> broken : List.<Map<String, Object>>of(
                Map.of("earnPercent", "101"),
                Map.of("earnPercent", "-1"),
                Map.of("earnPercent", "1.555"),
                Map.of("ranks", List.of(rank("SENPAI", "500", "1"), rank("SENSEI", "500", "2"))),
                Map.of("ranks", List.of(rank("SENPAI", "500", "1"), rank("SENPAI", "600", "2"))),
                Map.of("ranks", List.of(rank("SENPAI", "0", "1"))))) {
            mvc.perform(as(Role.ADMIN, body(put(RULES), rules(broken)))).andExpect(status().isBadRequest());
        }
        assertThat(count("loyalty_rules")).isZero();
    }

    @Test
    void onlyAdminsChangeRulesAndBalances() throws Exception {
        User user = customer(1);
        mvc.perform(as(Role.STAFF, body(put(RULES), rules(Map.of())))).andExpect(status().isForbidden());
        mvc.perform(as(Role.STAFF, body(post(adjustments(user)), adjustment(UUID.randomUUID(), "5"))))
                .andExpect(status().isForbidden());
        assertThat(count("bonus_entries")).isZero();
    }

    @Test
    void anAdjustmentIsMadeOnceWithAReason() throws Exception {
        User user = customer(1);
        UUID request = UUID.randomUUID();
        List<Integer> results = together(Collections.nCopies(
                5,
                () -> mvc.perform(as(Role.ADMIN, body(post(adjustments(user)), adjustment(request, "12.50"))))
                        .andReturn()
                        .getResponse()
                        .getStatus()));

        assertThat(results).containsOnly(200);
        assertThat(balance(user)).isEqualTo("12.50");
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action = 'BONUS_ADJUST'", Integer.class))
                .isEqualTo(1);
        for (Map<String, Object> broken : List.<Map<String, Object>>of(
                adjustment(UUID.randomUUID(), "0"),
                adjustment(UUID.randomUUID(), "-12.51"),
                Map.of("requestId", UUID.randomUUID(), "amount", "1", "note", " "))) {
            mvc.perform(as(Role.ADMIN, body(post(adjustments(user)), broken))).andExpect(status().isBadRequest());
        }
        mvc.perform(as(Role.ADMIN, body(post(adjustments(user)), adjustment(request, "1"))))
                .andExpect(status().isConflict());
        mvc.perform(as(Role.STAFF, get("/admin/loyalty/accounts/" + user.getId() + "/entries")))
                .andExpect(jsonPath("$.data.content[0].note").value("Correction"))
                .andExpect(jsonPath("$.data.totalElements").value(1));
    }

    @Test
    void accountsAreListedAndFoundByPhone() throws Exception {
        give(customer(1), "5");
        give(customer(2), "15");

        mvc.perform(as(Role.STAFF, get("/admin/loyalty/accounts").param("sort", "balance_desc")))
                .andExpect(jsonPath("$.data.content[0].balance").value("15.00"))
                .andExpect(jsonPath("$.data.content[1].rank").value("KOHAI"));
        mvc.perform(as(Role.STAFF, get("/admin/loyalty/accounts").param("q", "500000001")))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].balance").value("5.00"));
        mvc.perform(as(Role.STAFF, get("/admin/loyalty/accounts").param("q", "nobody")))
                .andExpect(jsonPath("$.data.totalElements").value(0));
    }
}
