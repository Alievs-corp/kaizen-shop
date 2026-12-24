package az.kaizenshop.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.support.ApiTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

class AuthApiTest extends ApiTest {

    private static final String PHONE = "+994501112233";

    @Test
    void verifyingACodeCreatesACustomerAndSignsThemIn() throws Exception {
        JsonNode session = signIn("+994 (50) 111-22-33");

        assertThat(session.get("tokenType").asString()).isEqualTo("Bearer");
        assertThat(session.get("expiresIn").asLong()).isEqualTo(3600);
        assertThat(session.get("user").get("phone").asString()).isEqualTo(PHONE);
        assertThat(session.get("user").get("role").asString()).isEqualTo("CUSTOMER");
        assertThat(session.get("user").get("locale").asString()).isEqualTo("az");

        me(session.get("accessToken").asString())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.phone").value(PHONE));
        assertThat(count("users")).isEqualTo(1);
    }

    @Test
    void profileUpdatesAreValidatedAndSaved() throws Exception {
        String access = signIn(PHONE).get("accessToken").asString();

        mvc.perform(body(patch("/me"), Map.of("name", "  Aysel  ", "locale", "ru"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + access))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Aysel"))
                .andExpect(jsonPath("$.data.locale").value("ru"));
        mvc.perform(body(patch("/me"), Map.of("locale", "de"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + access))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.locale").exists());
    }

    @Test
    void refreshRotatesTheTokenAndRejectsTheOldOne() throws Exception {
        String first = signIn(PHONE).get("refreshToken").asString();

        JsonNode rotated = data(refresh(first).andExpect(status().isOk()));
        String second = rotated.get("refreshToken").asString();

        assertThat(second).isNotEqualTo(first);
        refresh(first).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.success").value(false));
        refresh(second).andExpect(status().isOk());
    }

    @Test
    void tokensCannotBeUsedForTheWrongPurpose() throws Exception {
        JsonNode session = signIn(PHONE);

        refresh(session.get("accessToken").asString()).andExpect(status().isUnauthorized());
        me(session.get("refreshToken").asString()).andExpect(status().isUnauthorized());
        refresh("not-a-token").andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesBothTokens() throws Exception {
        JsonNode session = signIn(PHONE);
        String access = session.get("accessToken").asString();
        String refresh = session.get("refreshToken").asString();

        mvc.perform(body(post("/auth/logout"), Map.of("refreshToken", refresh))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + access))
                .andExpect(status().isOk());

        me(access).andExpect(status().isUnauthorized());
        refresh(refresh).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutWorksWithOnlyARefreshToken() throws Exception {
        String refresh = signIn(PHONE).get("refreshToken").asString();

        mvc.perform(body(post("/auth/logout"), Map.of("refreshToken", refresh))).andExpect(status().isOk());

        refresh(refresh).andExpect(status().isUnauthorized());
    }

    @Test
    void blockedAccountsCannotSignInOrRefresh() throws Exception {
        String refresh = signIn(PHONE).get("refreshToken").asString();
        jdbc.update("update users set status = 'BLOCKED'");

        refresh(refresh).andExpect(status().isForbidden());
    }

    @Test
    void codeRequestsAreRateLimited() throws Exception {
        for (int i = 0; i < 3; i++) {
            requestCode(PHONE).andExpect(status().isOk());
        }

        requestCode(PHONE)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void badInputIsRejected() throws Exception {
        requestCode("0501112233").andExpect(status().isBadRequest());
        requestCode("").andExpect(status().isBadRequest()).andExpect(jsonPath("$.data.phone").exists());
        mvc.perform(body(post("/auth/otp/verify"), Map.of("phone", PHONE, "code", "abc")))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/auth/otp/request")).andExpect(status().isMethodNotAllowed());
    }

    private ResultActions requestCode(String phone) throws Exception {
        return mvc.perform(body(post("/auth/otp/request"), Map.of("phone", phone)));
    }

    private ResultActions refresh(String refreshToken) throws Exception {
        return mvc.perform(body(post("/auth/refresh"), Map.of("refreshToken", refreshToken)));
    }

    private ResultActions me(String token) throws Exception {
        return mvc.perform(get("/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    private JsonNode signIn(String phone) throws Exception {
        requestCode(phone).andExpect(status().isOk());
        String code = otpSender.codeFor(PhoneNumbers.normalize(phone));
        return data(mvc.perform(body(post("/auth/otp/verify"), Map.of("phone", phone, "code", code)))
                .andExpect(status().isOk()));
    }

    private JsonNode data(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString()).get("data");
    }
}
