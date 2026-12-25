package az.kaizenshop.settings;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

class AdminSettingsApiTest extends ApiTest {

    @Test
    void administratorsReplaceTheSingleSettingsRow() throws Exception {
        save(Role.ADMIN, Map.of("phone", "+994 50 000 00 00", "email", "shop@example.com"))
                .andExpect(status().isOk());
        save(Role.ADMIN, Map.of("instagramUrl", "https://instagram.com/kaizen")).andExpect(status().isOk());

        mvc.perform(get("/settings"))
                .andExpect(jsonPath("$.data.instagramUrl").value("https://instagram.com/kaizen"))
                .andExpect(jsonPath("$.data.phone").value(""));
        assertThat(count("store_settings")).isEqualTo(1);
        assertThat(count("audit_logs")).isEqualTo(2);
    }

    @Test
    void staffCanReadButNotChangeThem() throws Exception {
        mvc.perform(as(Role.STAFF, get("/admin/settings"))).andExpect(status().isOk());
        save(Role.STAFF, Map.of("phone", "1")).andExpect(status().isForbidden());
        assertThat(count("store_settings")).isZero();
    }

    @Test
    void rejectsUnsafeLinksAndBadContacts() throws Exception {
        save(Role.ADMIN, Map.of("telegramUrl", "javascript:alert(1)", "email", "nope", "phone", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.telegramUrl").exists())
                .andExpect(jsonPath("$.data.email").exists())
                .andExpect(jsonPath("$.data.phone").exists());
    }

    private ResultActions save(Role role, Map<String, String> payload)
            throws Exception {
        return mvc.perform(as(role, body(put("/admin/settings"), payload)));
    }
}
