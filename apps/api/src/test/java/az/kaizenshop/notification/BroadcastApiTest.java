package az.kaizenshop.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.catalog.Category;
import az.kaizenshop.catalog.Product;
import az.kaizenshop.catalog.ProductStatus;
import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserRepository;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class BroadcastApiTest extends ApiTest {

    @Autowired
    private UserRepository users;

    @Autowired
    private BroadcastDispatcher dispatcher;

    private UUID aylin;
    private UUID murad;
    private UUID leyla;

    @BeforeEach
    void seed() {
        aylin = user("+994501112233", "az");
        murad = user("+994502223344", "ru");
        leyla = user("+994503334455", "az");
    }

    @Test
    void nobodyIsOptedInUntilTheyAsk() throws Exception {
        mvc.perform(get("/notifications/preferences")).andExpect(status().isUnauthorized());
        mvc.perform(by(aylin, get("/notifications/preferences")))
                .andExpect(jsonPath("$.data.sms").value(false))
                .andExpect(jsonPath("$.data.inApp").value(false))
                .andExpect(jsonPath("$.data.newProducts").value(false));
        String draft = draft("SMS");
        act(draft, "send").andExpect(status().isConflict());
        dispatcher.run();

        assertThat(smsSender.messages()).isEmpty();
        assertThat(count("broadcast_deliveries")).isZero();
        assertThat(statusOf(draft)).isEqualTo("DRAFT");
    }

    @Test
    void reachesOnlyThoseWhoAgreedInTheirOwnLanguage() throws Exception {
        consent(aylin, true, false, false);
        consent(murad, true, false, false);
        consent(leyla, false, true, true);

        String id = draft("SMS");
        act(id, "send").andExpect(jsonPath("$.data.status").value("SENDING"));
        dispatcher.run();

        assertThat(smsSender.messages()).containsExactlyInAnyOrder(
                new SmsMessage("+994501112233", "Salam"), new SmsMessage("+994502223344", "Привет"));
        mvc.perform(as(Role.STAFF, get("/admin/broadcasts/" + id)))
                .andExpect(jsonPath("$.data.status").value("SENT"))
                .andExpect(jsonPath("$.data.deliveries.sent").value(2))
                .andExpect(jsonPath("$.data.deliveries.total").value(2));
    }

    @Test
    void whoeverOptsOutAfterTheAudienceWasChosenReceivesNothing() throws Exception {
        for (UUID user : List.of(aylin, murad)) {
            consent(user, true, true, true);
        }
        String sms = draft("SMS");
        String news = draft("IN_APP");
        act(sms, "send").andExpect(status().isOk());
        act(news, "send").andExpect(status().isOk());
        assertThat(count("broadcast_deliveries")).isEqualTo(4);

        consent(aylin, false, false, false);
        jdbc.update("update users set status = 'BLOCKED' where id = ?", murad);
        dispatcher.run();
        dispatcher.run();

        assertThat(smsSender.messages()).isEmpty();
        assertThat(count("notifications")).isZero();
        mvc.perform(as(Role.STAFF, get("/admin/broadcasts/" + sms)))
                .andExpect(jsonPath("$.data.status").value("SENT"))
                .andExpect(jsonPath("$.data.deliveries.skipped").value(2));
    }

    @Test
    void optingOutBetweenTwoMessagesStopsTheSecond() throws Exception {
        consent(aylin, true, false, false);
        consent(murad, true, false, false);
        act(draft("SMS"), "send").andExpect(status().isOk());
        smsSender.answerWith(message -> {
            jdbc.update("update notification_preferences set sms_consent_at = null");
            return SmsResult.sent("ref");
        });

        dispatcher.run();

        assertThat(smsSender.messages()).hasSize(1);
    }

    @Test
    void sendingAgainOrFromSeveralWorkersAtOnceDeliversOnce() throws Exception {
        List<String> phones = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            String phone = "+9945500000" + (10 + i);
            phones.add(phone);
            consent(user(phone, "az"), true, false, false);
        }
        String id = draft("SMS");
        ExecutorService workers = Executors.newFixedThreadPool(4);
        try {
            List<Callable<Integer>> requests = Collections.nCopies(
                    4, () -> act(id, "send").andReturn().getResponse().getStatus());
            for (Future<Integer> answer : workers.invokeAll(requests)) {
                assertThat(answer.get()).isEqualTo(200);
            }
            assertThat(count("broadcast_deliveries")).isEqualTo(phones.size());
            for (Future<Object> run : workers.invokeAll(Collections.nCopies(4, Executors.callable(dispatcher::run)))) {
                run.get();
            }
        } finally {
            workers.shutdownNow();
        }
        act(id, "send").andExpect(status().isOk());
        jdbc.update("update broadcast_deliveries set next_attempt_at = created_at");
        dispatcher.run();

        assertThat(smsSender.phones()).isEqualTo(phones);
        assertThat(statusOf(id)).isEqualTo("SENT");
    }

    @Test
    void retriesOnlyMessagesThatCertainlyWereNotSent() throws Exception {
        for (UUID user : List.of(aylin, murad, leyla)) {
            consent(user, true, false, false);
        }
        smsSender.answerWith(message -> switch (message.phone()) {
            case "+994501112233" -> SmsResult.rejected("Brevo answered 400");
            case "+994502223344" -> SmsResult.unconfirmed("Brevo did not confirm");
            default -> throw new IllegalStateException("lost");
        });
        String id = draft("SMS");
        act(id, "send").andExpect(status().isOk());
        dispatcher.run();
        mvc.perform(as(Role.STAFF, get("/admin/broadcasts/" + id)))
                .andExpect(jsonPath("$.data.deliveries.failed").value(1))
                .andExpect(jsonPath("$.data.deliveries.unconfirmed").value(2));

        smsSender.clear();
        act(id, "retry").andExpect(jsonPath("$.data.status").value("SENDING"));
        dispatcher.run();

        assertThat(smsSender.phones()).containsExactly("+994501112233");
        act(id, "retry").andExpect(status().isConflict());
    }

    @Test
    void waitsBeforeTryingATemporaryFailureAgainAndGivesUp() throws Exception {
        consent(aylin, true, false, false);
        smsSender.answerWith(message -> SmsResult.notSent("Brevo answered 429"));
        String id = draft("SMS");
        act(id, "send").andExpect(status().isOk());
        for (int i = 0; i < 6; i++) {
            dispatcher.run();
        }
        assertThat(smsSender.messages()).hasSize(1);
        for (int i = 0; i < 6; i++) {
            jdbc.update("update broadcast_deliveries set next_attempt_at = created_at");
            dispatcher.run();
        }

        assertThat(smsSender.messages()).hasSize(BroadcastDispatcher.MAX_ATTEMPTS);
        mvc.perform(as(Role.STAFF, get("/admin/broadcasts/" + id)))
                .andExpect(jsonPath("$.data.status").value("SENT"))
                .andExpect(jsonPath("$.data.deliveries.failed").value(1));
    }

    @Test
    void neverRepeatsAMessageAStoppedWorkerLeftBehind() throws Exception {
        consent(aylin, true, false, false);
        String id = draft("SMS");
        act(id, "send").andExpect(status().isOk());
        Instant longAgo = Instant.now().minus(BroadcastDispatcher.ABANDONED_AFTER).minusSeconds(60);
        jdbc.update(
                "update broadcast_deliveries set status = 'SENDING', claimed_at = ?", longAgo.atOffset(ZoneOffset.UTC));

        dispatcher.run();

        assertThat(smsSender.messages()).isEmpty();
        mvc.perform(as(Role.STAFF, get("/admin/broadcasts/" + id)))
                .andExpect(jsonPath("$.data.status").value("SENT"))
                .andExpect(jsonPath("$.data.deliveries.unconfirmed").value(1));
    }

    @Test
    void stoppingKeepsTheRestFromBeingSent() throws Exception {
        consent(aylin, true, false, false);
        String id = draft("SMS");
        act(id, "cancel").andExpect(status().isConflict());
        act(id, "send").andExpect(status().isOk());
        act(id, "cancel").andExpect(jsonPath("$.data.status").value("CANCELLED"));
        act(id, "send").andExpect(jsonPath("$.data.status").value("CANCELLED"));

        dispatcher.run();

        assertThat(smsSender.messages()).isEmpty();
        assertThat(count("audit_logs")).isEqualTo(3);
    }

    @Test
    void newsAppearsInTheLanguageOfTheReader() throws Exception {
        consent(aylin, false, true, false);
        act(draft("IN_APP"), "send").andExpect(status().isOk());
        dispatcher.run();
        dispatcher.run();

        mvc.perform(by(aylin, get("/notifications")).header(HttpHeaders.ACCEPT_LANGUAGE, "ru"))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].kind").value("NEWS"))
                .andExpect(jsonPath("$.data.content[0].product").value(nullValue()))
                .andExpect(jsonPath("$.data.content[0].title").value("Новость"))
                .andExpect(jsonPath("$.data.content[0].text").value("Привет"));
        mvc.perform(by(murad, get("/notifications"))).andExpect(jsonPath("$.data.totalElements").value(0));
        assertThat(smsSender.messages()).isEmpty();
    }

    @Test
    void announcesANewProductOnceToThoseWhoAskedForIt() throws Exception {
        consent(aylin, true, true, false);
        consent(murad, false, false, true);
        Category figures = category("figures", null);
        Product statue = product("statue", figures, null, p -> {
            p.setStatus(ProductStatus.DRAFT);
            p.setNewArrival(true);
            variant(p, "", "10.00", 1);
        });
        for (String next : List.of("ACTIVE", "DRAFT", "ACTIVE", "ARCHIVED", "ACTIVE")) {
            mvc.perform(as(
                            Role.STAFF,
                            body(patch("/admin/products/" + statue.getId() + "/status"), Map.of("status", next))))
                    .andExpect(status().isOk());
        }
        dispatcher.run();

        assertThat(count("broadcasts")).isEqualTo(1);
        mvc.perform(by(murad, get("/notifications")))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].kind").value("NEW_PRODUCT"))
                .andExpect(jsonPath("$.data.content[0].product.slug").value("statue"));
        mvc.perform(by(aylin, get("/notifications"))).andExpect(jsonPath("$.data.totalElements").value(0));
    }

    @Test
    void validatesAndLocksWhatWasSent() throws Exception {
        mvc.perform(as(Role.STAFF, body(post("/admin/broadcasts"), form("IN_APP", "", "Salam"))))
                .andExpect(jsonPath("$.data['title.az']").exists());
        mvc.perform(as(Role.STAFF, body(post("/admin/broadcasts"), form("SMS", "", "a".repeat(301)))))
                .andExpect(jsonPath("$.data['text.az']").exists());

        consent(aylin, false, true, false);
        String id = draft("IN_APP");
        act(id, "send").andExpect(status().isOk());
        mvc.perform(as(Role.STAFF, body(put("/admin/broadcasts/" + id), form("IN_APP", "Yeni", "Mətn"))))
                .andExpect(status().isConflict());
        mvc.perform(as(Role.STAFF, delete("/admin/broadcasts/" + id))).andExpect(status().isConflict());
        mvc.perform(as(Role.STAFF, get("/admin/broadcasts").param("q", "xəbər").param("channel", "IN_APP")))
                .andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(as(Role.STAFF, get("/admin/broadcasts/audience")))
                .andExpect(jsonPath("$.data.inApp").value(1))
                .andExpect(jsonPath("$.data.sms").value(0));
    }

    private ResultActions act(String id, String action) throws Exception {
        return mvc.perform(as(Role.ADMIN, post("/admin/broadcasts/" + id + "/" + action)));
    }

    private String draft(String channel) throws Exception {
        String response = mvc.perform(
                        as(Role.ADMIN, body(post("/admin/broadcasts"), form(channel, "Xəbər", "Salam"))))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return json.readTree(response).get("data").get("id").asString();
    }

    private static Map<String, Object> form(String channel, String title, String text) {
        return Map.of(
                "channel", channel,
                "title", Map.of("az", title, "ru", "Новость"),
                "text", Map.of("az", text, "ru", "Привет"));
    }

    private void consent(UUID userId, boolean sms, boolean inApp, boolean newProducts) throws Exception {
        Map<String, Object> wanted = Map.of("sms", sms, "inApp", inApp, "newProducts", newProducts);
        mvc.perform(by(userId, body(put("/notifications/preferences"), wanted)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sms").value(sms));
    }

    private String statusOf(String id) {
        return jdbc.queryForObject("select status from broadcasts where id = ?", String.class, UUID.fromString(id));
    }

    private UUID user(String phone, String locale) {
        User user = new User();
        user.setPhone(phone);
        user.setLocale(locale);
        return users.save(user).getId();
    }

    private MockHttpServletRequestBuilder by(UUID userId, MockHttpServletRequestBuilder request) {
        return request.header(
                HttpHeaders.AUTHORIZATION, "Bearer " + jwt.issueAccess(userId, Role.CUSTOMER).token());
    }
}
