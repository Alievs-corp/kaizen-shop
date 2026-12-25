package az.kaizenshop.mysterybox;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Franchise;
import az.kaizenshop.security.Role;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;

class MysteryBoxApiTest extends MysteryBoxTest {

    private static final String ADMIN = "/admin/mystery-boxes";

    @Autowired
    private MysteryBoxSales sales;

    @Test
    void guestsSeeActiveBoxesAndWhatTheyMayContain() throws Exception {
        Franchise ronin = franchise("ronin");
        List<UUID> ids = variants(3, 1);
        jdbc.update("update product_variants set stock = 0 where id = ?", ids.get(0));
        UUID limited = box("limited", ids, b -> {
            b.setFranchiseId(ronin.getId());
            b.setSeriesLimit(10);
        });
        box("hidden", ids, b -> b.setActive(false));

        mvc.perform(get("/mystery-boxes").header(HttpHeaders.ACCEPT_LANGUAGE, "ru"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].theme.name").value("ronin ru"))
                .andExpect(jsonPath("$.data[0].price").value("25.00"))
                .andExpect(jsonPath("$.data[0].approximateValue").value("40.00"))
                .andExpect(jsonPath("$.data[0].remaining").value(10))
                .andExpect(jsonPath("$.data[0].available").value(true));
        mvc.perform(get("/mystery-boxes/limited"))
                .andExpect(jsonPath("$.data.possibleItems.length()").value(2))
                .andExpect(content().string(Matchers.not(Matchers.containsString("weight"))));
        mvc.perform(get("/mystery-boxes/hidden")).andExpect(status().isNotFound());

        sales.sell(UUID.randomUUID(), limited, aylin);
        mvc.perform(get("/mystery-boxes"))
                .andExpect(jsonPath("$.data[0].remaining").value(9))
                .andExpect(jsonPath("$.data[0].available").value(false));
    }

    @Test
    void staffManageABoxAndItsPool() throws Exception {
        List<UUID> ids = variants(3, 5);
        String response = mvc.perform(as(Role.STAFF, body(post(ADMIN), form(ids, Map.of()))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.slug").value("ejdaha-qutusu"))
                .andExpect(jsonPath("$.data.availableItems").value(3))
                .andExpect(jsonPath("$.data.pool[0].weight").value(5))
                .andReturn()
                .getResponse()
                .getContentAsString();
        String address = ADMIN + "/" + json.readTree(response).get("data").get("id").asString();

        mvc.perform(as(Role.STAFF, body(put(address), form(ids.subList(1, 3), Map.of("price", "30.50", "seriesLimit", 7)))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.price").value("30.50"))
                .andExpect(jsonPath("$.data.seriesLimit").value(7))
                .andExpect(jsonPath("$.data.pool.length()").value(2));
        mvc.perform(as(Role.STAFF, get(ADMIN))).andExpect(jsonPath("$.data.length()").value(1));
        mvc.perform(as(Role.STAFF, delete(address))).andExpect(status().isOk());
        assertThat(count("mystery_boxes")).isZero();
        assertThat(count("audit_logs")).isEqualTo(3);
    }

    @Test
    void namesTheFieldThatIsWrong() throws Exception {
        List<UUID> ids = variants(2, 5);
        rejected(form(ids, Map.of("itemCount", 3)), "pool");
        rejected(form(List.of(ids.get(0), ids.get(0)), Map.of()), "pool");
        rejected(form(List.of(ids.get(0), UUID.randomUUID()), Map.of()), "pool");
        rejected(form(ids, Map.of("franchiseId", UUID.randomUUID())), "franchiseId");
        rejected(form(ids, Map.of("price", "0.00")), "price");
        rejected(form(ids, Map.of("approximateValue", "1.999")), "approximateValue");
        rejected(form(ids, Map.of("seriesLimit", 0)), "seriesLimit");
        mvc.perform(as(Role.STAFF, body(post(ADMIN), form(List.of(), Map.of("active", false)))))
                .andExpect(status().isCreated());
    }

    @Test
    void aSoldBoxKeepsItsHistory() throws Exception {
        List<UUID> ids = variants(3, 5);
        UUID box = box("box", ids, b -> b.setSeriesLimit(5));
        UUID reference = UUID.randomUUID();
        sales.sell(reference, box, aylin);
        sales.sell(UUID.randomUUID(), box, aylin);
        sales.markDelivered(reference);

        rejectedUpdate(box, form(ids, Map.of("seriesLimit", 1)), "seriesLimit");
        mvc.perform(as(Role.STAFF, delete(ADMIN + "/" + box))).andExpect(status().isConflict());
        jdbc.update("delete from product_variants");
        mvc.perform(as(Role.STAFF, get(ADMIN))).andExpect(jsonPath("$.data[0].pool.length()").value(0));
        mvc.perform(get("/mystery-boxes")).andExpect(jsonPath("$.data[0].available").value(false));
        mvc.perform(get("/me/mystery-boxes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwt.issueAccess(aylin, Role.CUSTOMER).token()))
                .andExpect(jsonPath("$.data.content[?(@.status == 'DELIVERED')].items.length()").value(2));
    }

    private void rejected(Map<String, Object> form, String field) throws Exception {
        mvc.perform(as(Role.STAFF, body(post(ADMIN), form)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data." + field).exists());
    }

    private void rejectedUpdate(UUID id, Map<String, Object> form, String field) throws Exception {
        mvc.perform(as(Role.STAFF, body(put(ADMIN + "/" + id), form)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data." + field).exists());
    }

    private static Map<String, Object> form(List<UUID> variantIds, Map<String, Object> changes) {
        Map<String, Object> form = new HashMap<>(Map.of(
                "name", Map.of("az", "Əjdaha qutusu"),
                "accent", "sun",
                "price", "25.00",
                "approximateValue", "40.00",
                "itemCount", 2,
                "sortOrder", 1,
                "active", true,
                "pool", variantIds.stream().map(id -> Map.of("variantId", id, "weight", 5)).toList()));
        form.putAll(changes);
        return form;
    }
}
