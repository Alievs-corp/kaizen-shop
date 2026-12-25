package az.kaizenshop.branch;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;

class AdminBranchApiTest extends ApiTest {

    @Test
    void createsHidesAndDeletesABranch() throws Exception {
        String response = mvc.perform(as(Role.STAFF, body(post("/admin/branches"), payload("40.3777"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.latitude").value(40.3777))
                .andExpect(jsonPath("$.data.active").value(true))
                .andReturn()
                .getResponse()
                .getContentAsString();
        String id = json.readTree(response).get("data").get("id").asString();
        mvc.perform(get("/branches")).andExpect(jsonPath("$.data.length()").value(1));

        Map<String, Object> hidden = payload("40.3777");
        hidden.put("active", false);
        mvc.perform(as(Role.STAFF, body(put("/admin/branches/" + id), hidden))).andExpect(status().isOk());
        mvc.perform(get("/branches")).andExpect(jsonPath("$.data.length()").value(0));
        mvc.perform(as(Role.STAFF, get("/admin/branches"))).andExpect(jsonPath("$.data.length()").value(1));

        mvc.perform(as(Role.STAFF, delete("/admin/branches/" + id))).andExpect(status().isOk());
        assertThat(count("branches")).isZero();
        assertThat(count("audit_logs")).isEqualTo(3);
    }

    @Test
    void rejectsCoordinatesOutsideTheMap() throws Exception {
        mvc.perform(as(Role.STAFF, body(post("/admin/branches"), payload("90.5"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.latitude").exists());
        assertThat(count("branches")).isZero();
    }

    private static Map<String, Object> payload(String latitude) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("name", "Nizami");
        payload.put("city", "Bakı");
        payload.put("latitude", latitude);
        payload.put("longitude", "49.892");
        payload.put("phone", "+994 12 000 00 00");
        return payload;
    }
}
