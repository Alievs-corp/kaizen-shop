package az.kaizenshop.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.support.CustomerTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

class EmailSignInTest extends CustomerTest {

    private static final String EMAIL = "aysel@example.com";
    private static final String PASSWORD = "moon-blade-7";

    @Test
    void anEmailAndAPasswordCreateACustomerWithoutACode() throws Exception {
        JsonNode session = register(" Aysel@Example.com ", PASSWORD);

        assertThat(session.get("user").get("email").asString()).isEqualTo(EMAIL);
        assertThat(session.get("user").get("phone").isNull()).isTrue();
        assertThat(session.get("user").get("role").asString()).isEqualTo("CUSTOMER");
        assertThat(otpSender.codeFor(EMAIL)).isNull();
        mvc.perform(get("/me").header(HttpHeaders.AUTHORIZATION, token(session)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value(EMAIL));
    }

    @Test
    void thePasswordIsStoredAsAHashAndNeverReturned() throws Exception {
        JsonNode session = register(EMAIL, PASSWORD);

        String hash = jdbc.queryForObject("select password_hash from users where email = ?", String.class, EMAIL);
        assertThat(hash).startsWith("$2").doesNotContain(PASSWORD);
        assertThat(session.toString()).doesNotContain(hash).doesNotContain("assword");
    }

    @Test
    void signingInNeedsTheRightPassword() throws Exception {
        register(EMAIL, PASSWORD);

        send("login", "AYSEL@example.com", PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.email").value(EMAIL));
        send("login", EMAIL, "moon-blade-8")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Wrong email or password"));
        send("login", "nobody@example.com", PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Wrong email or password"));
    }

    @Test
    void anEmailIsRegisteredOnce() throws Exception {
        register(EMAIL, PASSWORD);

        send("register", "AYSEL@EXAMPLE.COM", "another-password").andExpect(status().isConflict());
        send("login", EMAIL, PASSWORD).andExpect(status().isOk());
        assertThat(count("users")).isEqualTo(1);
    }

    @Test
    void badEmailsAndPasswordsAreRejected() throws Exception {
        for (String email : new String[] {"aysel", "aysel@example", "ay sel@example.com", "a@b..com"}) {
            send("register", email, PASSWORD).andExpect(status().isBadRequest());
        }
        send("register", EMAIL, "short12").andExpect(status().isBadRequest());
        send("register", EMAIL, "ə".repeat(37)).andExpect(status().isBadRequest());
        assertThat(count("users")).isZero();
    }

    @Test
    void guessingAPasswordIsLimited() throws Exception {
        register(EMAIL, PASSWORD);
        for (int attempt = 0; attempt < 10; attempt++) {
            send("login", EMAIL, "wrong-password").andExpect(status().isUnauthorized());
        }

        send("login", EMAIL, PASSWORD).andExpect(status().isTooManyRequests());
    }

    @Test
    void aBlockedAccountCannotSignIn() throws Exception {
        register(EMAIL, PASSWORD);
        jdbc.update("update users set status = 'BLOCKED' where email = ?", EMAIL);

        send("login", EMAIL, PASSWORD).andExpect(status().isForbidden());
    }

    @Test
    void anAccountWithoutAPasswordCannotSignInByEmail() throws Exception {
        jdbc.update("update users set email = ? where id = ?", EMAIL, customer(1).getId());

        send("login", EMAIL, "no account has this password").andExpect(status().isUnauthorized());
    }

    @Test
    void theProfileTakesANameAndAPhone() throws Exception {
        JsonNode session = register(EMAIL, PASSWORD);

        profile(session, Map.of("name", "Aysel Nümunə", "phone", "+994 50 111 22 33"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Aysel Nümunə"))
                .andExpect(jsonPath("$.data.phone").value("+994501112233"));
        profile(session, Map.of("phone", "12"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.phone").exists());
        profile(session, Map.of("phone", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.phone").isEmpty());
    }

    @Test
    void aPhoneTypedIntoAProfileGivesNoAccessToItsOwnersAccount() throws Exception {
        String phone = "+994501112233";
        JsonNode session = register(EMAIL, PASSWORD);
        profile(session, Map.of("phone", phone)).andExpect(status().isOk());

        JsonNode staff = data(
                as(Role.ADMIN, body(post("/admin/staff"), Map.of("phone", phone, "name", "Murad", "role", "ADMIN"))),
                201);

        assertThat(staff.get("id").asString()).isNotEqualTo(session.get("user").get("id").asString());
        mvc.perform(get("/me").header(HttpHeaders.AUTHORIZATION, token(session)))
                .andExpect(jsonPath("$.data.role").value("CUSTOMER"));
    }

    @Test
    void aPhoneUsedToSignInCannotBeChangedInTheProfile() throws Exception {
        mvc.perform(by(customer(1), body(patch("/me"), Map.of("phone", "+994501112233"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void staffFindACustomerByEmail() throws Exception {
        register(EMAIL, PASSWORD);
        register("murad@example.com", PASSWORD);

        mvc.perform(as(Role.ADMIN, get("/admin/customers").param("q", "AYSEL@")))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].email").value(EMAIL));
    }

    private ResultActions profile(JsonNode session, Map<String, String> content) throws Exception {
        return mvc.perform(body(patch("/me"), content).header(HttpHeaders.AUTHORIZATION, token(session)));
    }

    private JsonNode register(String email, String password) throws Exception {
        String response = send("register", email, password)
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return json.readTree(response).get("data");
    }

    private ResultActions send(String action, String email, String password) throws Exception {
        return mvc.perform(body(post("/auth/" + action), Map.of("email", email, "password", password)));
    }

    private static String token(JsonNode session) {
        return "Bearer " + session.get("accessToken").asString();
    }
}
