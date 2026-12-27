package az.kaizenshop.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.support.ApiTest;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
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
    void refreshRotatesTheToken() throws Exception {
        String first = signIn(PHONE).get("refreshToken").asString();

        String second = data(refresh(first).andExpect(status().isOk())).get("refreshToken").asString();

        assertThat(second).isNotEqualTo(first);
        refresh(second).andExpect(status().isOk());
        assertThat(count("user_sessions")).isEqualTo(1);
    }

    @Test
    void aSecondRefreshAtTheSameMomentGetsTheSameSession() throws Exception {
        String first = signIn(PHONE).get("refreshToken").asString();

        JsonNode winner = data(refresh(first).andExpect(status().isOk()));
        JsonNode late = data(refresh(first).andExpect(status().isOk()));

        assertThat(tokenId(late)).isEqualTo(tokenId(winner));
        me(late.get("accessToken").asString()).andExpect(status().isOk());
        refresh(late.get("refreshToken").asString()).andExpect(status().isOk());
    }

    private String tokenId(JsonNode session) throws Exception {
        String payload = session.get("refreshToken").asString().split("\\.")[1];
        return json.readTree(Base64.getUrlDecoder().decode(payload)).get("jti").asString();
    }

    @Test
    void refreshesThatRunTogetherShareOneSession() throws Exception {
        String first = signIn(PHONE).get("refreshToken").asString();
        CountDownLatch start = new CountDownLatch(1);
        List<Future<String>> running = new ArrayList<>();
        try (ExecutorService executor = Executors.newFixedThreadPool(4)) {
            for (int i = 0; i < 4; i++) {
                running.add(executor.submit(() -> {
                    start.await();
                    return data(refresh(first).andExpect(status().isOk())).get("refreshToken").asString();
                }));
            }
            start.countDown();
        }

        Set<String> issued = new HashSet<>();
        for (Future<String> result : running) {
            issued.add(result.get());
        }
        assertThat(issued).hasSize(1);
        refresh(issued.iterator().next()).andExpect(status().isOk());
    }

    @Test
    void reusingAReplacedTokenAfterTheGraceClosesTheSession() throws Exception {
        String first = signIn(PHONE).get("refreshToken").asString();
        JsonNode rotated = data(refresh(first).andExpect(status().isOk()));
        jdbc.update("update user_sessions set rotated_at = ?", OffsetDateTime.now(ZoneOffset.UTC).minusSeconds(31));

        refresh(first).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.success").value(false));

        refresh(rotated.get("refreshToken").asString()).andExpect(status().isUnauthorized());
        me(rotated.get("accessToken").asString()).andExpect(status().isUnauthorized());
    }

    @Test
    void anOlderTokenClosesTheSessionEvenWithinTheGrace() throws Exception {
        String first = signIn(PHONE).get("refreshToken").asString();
        String second = data(refresh(first)).get("refreshToken").asString();
        String third = data(refresh(second)).get("refreshToken").asString();

        refresh(first).andExpect(status().isUnauthorized());
        refresh(third).andExpect(status().isUnauthorized());
    }

    @Test
    void sessionsAreListedAndClosedOneByOneOrTogether() throws Exception {
        String phone = signIn(PHONE).get("accessToken").asString();
        String laptop = signIn(PHONE).get("accessToken").asString();
        String stranger = signIn("+994559998877").get("accessToken").asString();

        JsonNode listed = data(authorized(get("/me/sessions"), laptop)
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].ip").value("127.0.0.1"))
                .andExpect(jsonPath("$.data[0].userAgent").value("Test browser")));
        String other = null;
        for (JsonNode session : listed) {
            if (!session.get("current").asBoolean()) {
                other = session.get("id").asString();
            }
        }

        authorized(delete("/me/sessions/" + other), stranger).andExpect(status().isNotFound());
        me(phone).andExpect(status().isOk());
        authorized(delete("/me/sessions/" + other), laptop).andExpect(status().isOk());
        me(phone).andExpect(status().isUnauthorized());
        me(laptop).andExpect(status().isOk());

        authorized(delete("/me/sessions"), laptop).andExpect(status().isOk());
        me(laptop).andExpect(status().isUnauthorized());
        me(stranger).andExpect(status().isOk());
    }

    @Test
    void anExpiredSessionIsClosedAndCleanedUp() throws Exception {
        JsonNode old = signIn(PHONE);
        jdbc.update("update user_sessions set expires_at = ?", OffsetDateTime.now(ZoneOffset.UTC).minusSeconds(1));

        me(old.get("accessToken").asString()).andExpect(status().isUnauthorized());
        refresh(old.get("refreshToken").asString()).andExpect(status().isUnauthorized());
        signIn(PHONE);
        assertThat(count("user_sessions")).isEqualTo(1);
    }

    @Test
    void aNewAccountTakesTheLanguageOfTheVisitor() throws Exception {
        requestCode(PHONE);
        String code = otpSender.codeFor(PHONE);

        mvc.perform(body(post("/auth/otp/verify"), Map.of("phone", PHONE, "code", code))
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "ru"))
                .andExpect(jsonPath("$.data.user.locale").value("ru"));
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
        requestCode(PHONE);
        mvc.perform(body(
                        post("/auth/otp/verify"), Map.of("phone", PHONE, "code", otpSender.codeFor(PHONE))))
                .andExpect(status().isForbidden());
    }

    @Test
    void blockingAnAccountStopsItsAccessTokenAtOnce() throws Exception {
        String access = signIn(PHONE).get("accessToken").asString();
        me(access).andExpect(status().isOk());

        jdbc.update("update users set status = 'BLOCKED'");

        me(access).andExpect(status().isUnauthorized());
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
    void anotherCodeNeedsAWait() throws Exception {
        requestCode(PHONE).andExpect(jsonPath("$.data.resendAfterSeconds").value(60));

        mvc.perform(body(post("/auth/otp/request"), Map.of("phone", PHONE))).andExpect(status().isTooManyRequests());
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

    private ResultActions authorized(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    private ResultActions requestCode(String phone) throws Exception {
        cache.delete("otp:cooldown:" + phone.replaceAll("[^+\\d]", ""));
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
        return data(mvc.perform(body(post("/auth/otp/verify"), Map.of("phone", phone, "code", code))
                        .header(HttpHeaders.USER_AGENT, "Test browser"))
                .andExpect(status().isOk()));
    }

    private JsonNode data(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString()).get("data");
    }
}
