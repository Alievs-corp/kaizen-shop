package az.kaizenshop.loyalty;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.CustomerTest;
import az.kaizenshop.user.User;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;

abstract class LoyaltyTest extends CustomerTest {

    protected static final String RULES = "/admin/loyalty/rules";

    @Autowired
    protected LoyaltyService loyalty;

    protected static Map<String, Object> rank(String rank, String threshold, String extraPercent) {
        Map<String, Object> request = new HashMap<>();
        request.put("rank", rank);
        request.put("threshold", threshold);
        request.put("extraPercent", extraPercent);
        return request;
    }

    protected static Map<String, Object> rules(Map<String, Object> changes) {
        Map<String, Object> rules = new HashMap<>();
        rules.put("active", true);
        rules.put("earnPercent", "5");
        rules.put("maxSpendPercent", "30");
        rules.put("minSpendTotal", "0");
        rules.put("referrerBonus", "0");
        rules.put("refereeBonus", "0");
        rules.put(
                "ranks",
                List.of(rank("KOHAI", null, "0"), rank("SENPAI", "100", "2"), rank("SENSEI", "500", "5")));
        rules.putAll(changes);
        return rules;
    }

    protected void setRules(Map<String, Object> changes) throws Exception {
        data(as(Role.ADMIN, body(put(RULES), rules(changes))), 200);
    }

    protected void give(User user, String amount) throws Exception {
        data(as(Role.ADMIN, body(post(adjustments(user)), adjustment(UUID.randomUUID(), amount))), 200);
    }

    protected static String adjustments(User user) {
        return "/admin/loyalty/accounts/" + user.getId() + "/adjustments";
    }

    protected static Map<String, Object> adjustment(UUID requestId, String amount) {
        return Map.of("requestId", requestId, "amount", amount, "note", "Correction");
    }

    protected String balance(User user) {
        return loyalty.standing(user.getId()).balance().toPlainString();
    }

    protected static int statusOf(Runnable action) {
        try {
            action.run();
            return 200;
        } catch (ApiException e) {
            return e.getStatus().value();
        }
    }
}
