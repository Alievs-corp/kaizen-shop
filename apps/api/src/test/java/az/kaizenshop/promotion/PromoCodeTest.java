package az.kaizenshop.promotion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class PromoCodeTest extends PromotionTest {

    private static final PromoBasis HUNDRED = new PromoBasis(new BigDecimal("100.00"), new BigDecimal("100.00"));

    @Autowired
    private PromoCodeService codes;

    @Test
    void everyRefusalNamesItsReason() throws Exception {
        User owner = customer(1);
        create(CODES, with(code("LATER", "PERCENT", "10"), "startsAt", in(1).toString()));
        create(CODES, with(with(code("OVER", "PERCENT", "10"), "startsAt", in(-3).toString()), "endsAt", in(-1).toString()));
        create(CODES, with(code("OFF", "PERCENT", "10"), "active", false));
        create(CODES, with(code("BIG", "PERCENT", "10"), "minTotal", "100.01"));
        create(CODES, with(code("MINE", "PERCENT", "10"), "userId", owner.getId()));
        create(CODES, with(code("REGULAR", "PERCENT", "10"), "withCampaigns", false));

        assertThat(problem("NOPE", null)).isEqualTo(OfferProblem.UNKNOWN);
        assertThat(problem("LATER", null)).isEqualTo(OfferProblem.NOT_STARTED);
        assertThat(problem("OVER", null)).isEqualTo(OfferProblem.EXPIRED);
        assertThat(problem("OFF", null)).isEqualTo(OfferProblem.UNKNOWN);
        assertThat(problem("BIG", null)).isEqualTo(OfferProblem.BELOW_MINIMUM);
        assertThat(problem("MINE", null)).isEqualTo(OfferProblem.UNKNOWN);
        assertThat(problem("MINE", customer(2).getId())).isEqualTo(OfferProblem.UNKNOWN);
        assertThat(problem(" mine ", owner.getId())).isNull();
        assertThat(codes.check("REGULAR", null, new PromoBasis(BigDecimal.TEN, BigDecimal.ZERO)).problem())
                .isEqualTo(OfferProblem.NOTHING_TO_DISCOUNT);
    }

    @Test
    void discountsRespectTheirLimits() throws Exception {
        create(CODES, code("THIRD", "PERCENT", "33.33"));
        create(CODES, with(code("CAPPED", "PERCENT", "50"), "maxDiscount", "15"));
        create(CODES, code("FIXED", "AMOUNT", "150"));

        assertThat(discount("THIRD")).isEqualByComparingTo("33.33");
        assertThat(discount("CAPPED")).isEqualByComparingTo("15");
        assertThat(discount("FIXED")).isEqualByComparingTo("100");
    }

    @Test
    void aLimitedCodeIsNeverUsedMoreOftenUnderConcurrency() throws Exception {
        create(CODES, with(code("THREE", "AMOUNT", "10"), "maxUses", 3));
        List<Callable<Integer>> calls = new ArrayList<>();
        for (int number = 1; number <= 8; number++) {
            UUID user = customer(number).getId();
            calls.add(() -> redeem(user, UUID.randomUUID(), "THREE"));
        }

        List<Integer> results = together(calls);

        assertThat(Collections.frequency(results, 200)).isEqualTo(3);
        assertThat(count("promo_redemptions")).isEqualTo(3);
        assertThat(usedCount()).isEqualTo(3);
        assertThat(problem("THREE", null)).isEqualTo(OfferProblem.USED_UP);
    }

    @Test
    void aCustomerUsesACodeOnceAndGetsItBackWhenTheOrderFails() throws Exception {
        create(CODES, with(code("ONCE", "AMOUNT", "10"), "maxUsesPerUser", 1));
        UUID user = customer(1).getId();
        UUID order = UUID.randomUUID();

        assertThat(together(Collections.nCopies(6, () -> redeem(user, order, "ONCE")))).containsOnly(200);
        assertThat(usedCount()).isEqualTo(1);
        assertThat(redeem(user, UUID.randomUUID(), "ONCE")).isEqualTo(409);
        assertThat(problem("ONCE", user)).isEqualTo(OfferProblem.ALREADY_USED);
        assertThat(redeem(customer(2).getId(), order, "ONCE")).isEqualTo(409);

        together(Collections.nCopies(4, () -> statusOf(() -> codes.release(order))));
        assertThat(usedCount()).isZero();
        assertThat(redeem(user, order, "ONCE")).isEqualTo(409);
        assertThat(redeem(user, UUID.randomUUID(), "ONCE")).isEqualTo(200);
    }

    @Test
    void aDiscountThatChangedSinceTheQuoteIsNotTaken() throws Exception {
        create(CODES, code("TEN", "AMOUNT", "10"));
        assertThat(statusOf(() -> codes.redeem(
                        customer(1).getId(), UUID.randomUUID(), "TEN", HUNDRED, new BigDecimal("50"))))
                .isEqualTo(409);
        assertThat(usedCount()).isZero();
    }

    @Test
    void personalOffersAreShownToTheirOwnerUntilUsed() throws Exception {
        User owner = customer(1);
        create(CODES, with(with(code("GIFT", "AMOUNT", "10"), "userId", owner.getId()), "maxUsesPerUser", 1));
        create(CODES, code("PUBLIC", "AMOUNT", "10"));

        mvc.perform(by(owner, get("/me/offers")))
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].code").value("GIFT"));
        mvc.perform(by(customer(2), get("/me/offers"))).andExpect(jsonPath("$.data").isEmpty());
        redeem(owner.getId(), UUID.randomUUID(), "GIFT");
        mvc.perform(by(owner, get("/me/offers"))).andExpect(jsonPath("$.data").isEmpty());
    }

    @Test
    void codesAreManagedAndAudited() throws Exception {
        User owner = customer(1);
        UUID id = id(create(CODES, with(code("spring-1", "PERCENT", "10"), "userId", owner.getId())));
        mvc.perform(as(Role.STAFF, get(CODES)))
                .andExpect(jsonPath("$.data.content[0].code").value("SPRING-1"))
                .andExpect(jsonPath("$.data.content[0].customer.phone").value(owner.getPhone()));
        create(CODES, with(code("AUTUMN", "PERCENT", "10"), "note", "Leaves"));
        mvc.perform(as(Role.STAFF, get(CODES).param("q", "Spring-1")))
                .andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(as(Role.STAFF, get(CODES).param("q", "%")))
                .andExpect(jsonPath("$.data.totalElements").value(0));
        mvc.perform(as(Role.STAFF, get(CODES).param("q", "leaves")))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].code").value("AUTUMN"));
        mvc.perform(as(Role.STAFF, get(CODES).param("personal", "true")))
                .andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(as(Role.STAFF, get(CODES).param("active", "true").param("sort", "code_asc")))
                .andExpect(jsonPath("$.data.content[0].code").value("AUTUMN"))
                .andExpect(jsonPath("$.data.content[1].code").value("SPRING-1"));
        for (Map<String, Object> broken : List.of(
                code("SPRING-1", "PERCENT", "5"),
                code("a b", "PERCENT", "5"),
                code("MUCH", "PERCENT", "100.01"),
                code("NONE", "PERCENT", "0"),
                with(code("BACK", "PERCENT", "5"), "endsAt", in(-2).toString()),
                with(code("WHO", "PERCENT", "5"), "userId", UUID.randomUUID()))) {
            mvc.perform(as(Role.ADMIN, body(post(CODES), broken))).andExpect(status().isBadRequest());
        }
        mvc.perform(as(Role.STAFF, body(post(CODES), code("STAFF", "PERCENT", "5"))))
                .andExpect(status().isForbidden());
        data(as(Role.ADMIN, body(put(CODES + "/" + id), code("SPRING-1", "PERCENT", "20"))), 200);

        redeem(owner.getId(), UUID.randomUUID(), "SPRING-1");
        mvc.perform(as(Role.ADMIN, delete(CODES + "/" + id))).andExpect(status().isConflict());
        String audited = jdbc.queryForObject(
                "select after_json from audit_logs where action = 'PROMO_CODE_CREATE' and entity_id = ?",
                String.class,
                id);
        assertThat(audited).contains(owner.getId().toString()).doesNotContain(owner.getPhone());
        UUID unused = id(create(CODES, code("UNUSED", "PERCENT", "5")));
        mvc.perform(as(Role.ADMIN, delete(CODES + "/" + unused))).andExpect(status().isOk());
    }

    private int redeem(UUID user, UUID order, String code) {
        return statusOf(() -> codes.redeem(user, order, code, HUNDRED, discountFor(code)));
    }

    private static BigDecimal discountFor(String code) {
        return new BigDecimal(code.startsWith("SPRING") ? "20" : "10");
    }

    private OfferProblem problem(String code, UUID user) {
        return codes.check(code, user, HUNDRED).problem();
    }

    private BigDecimal discount(String code) {
        return codes.check(code, null, HUNDRED).discount();
    }

    private int usedCount() {
        Integer used = jdbc.queryForObject("select sum(used_count) from promo_codes", Integer.class);
        return used == null ? 0 : used;
    }
}
