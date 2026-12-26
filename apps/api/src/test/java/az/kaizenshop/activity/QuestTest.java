package az.kaizenshop.activity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.loyalty.LoyaltyService;
import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.math.BigDecimal;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class QuestTest extends ActivityTest {

    private static final String QUESTS = "/admin/activity/quests";
    private static final String SUBMISSION = "/activity/quests/cosplay/submission";

    @Autowired
    private LoyaltyService loyalty;

    @BeforeEach
    void switchTheProgrammeOn() throws Exception {
        programme(true);
    }

    @Test
    void anApprovedAnswerIsRewardedInTheLedger() throws Exception {
        UUID quest = id(create(QUESTS, quest("5.50", null)));
        User user = customer(1);
        assertThat(submit(user, "https://example.com/photo")).isEqualTo(201);
        assertThat(submit(user, "Again")).isEqualTo(409);
        assertThat(balance(user)).isEqualTo("0.00");

        JsonNode approved = data(decision(quest, only(quest), "APPROVED", null), 200);

        assertThat(approved.get("status").asString()).isEqualTo("APPROVED");
        assertThat(balance(user)).isEqualTo("5.50");
        mvc.perform(by(user, get("/me/bonuses/entries")))
                .andExpect(jsonPath("$.data.content.length()").value(1))
                .andExpect(jsonPath("$.data.content[0].kind").value("QUEST"))
                .andExpect(jsonPath("$.data.content[0].reference").value(approved.get("id").asString()));
        assertThat(submit(user, "Again")).isEqualTo(409);
        mvc.perform(by(user, get("/me/quest-submissions")))
                .andExpect(jsonPath("$.data.content[0].submission.status").value("APPROVED"))
                .andExpect(jsonPath("$.data.content[0].quest.slug").value("cosplay"));
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action = 'QUEST_SUBMISSION_STATUS'", Long.class))
                .isEqualTo(1);
    }

    @Test
    void reviewersAtTheSameMomentRewardOnce() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        User user = customer(1);
        submit(user, "Done");
        JsonNode submission = only(quest);

        List<Integer> results = together(Collections.nCopies(
                6, () -> statusOf(decision(quest, submission, "APPROVED", null))));

        assertThat(Collections.frequency(results, 200)).isEqualTo(1);
        assertThat(Collections.frequency(results, 409)).isEqualTo(5);
        assertThat(balance(user)).isEqualTo("5.00");
        assertThat(approvedCount()).isEqualTo(1);
    }

    @Test
    void oneCustomerSubmitsOnceUnderConcurrency() throws Exception {
        create(QUESTS, quest("5", null));
        User user = customer(1);

        List<Integer> results = together(Collections.nCopies(6, () -> submit(user, "Done")));

        assertThat(Collections.frequency(results, 201)).isEqualTo(1);
        assertThat(Collections.frequency(results, 409)).isEqualTo(5);
        assertThat(count("quest_submissions")).isEqualTo(1);
    }

    @Test
    void theLimitOfRewardsHoldsUnderConcurrency() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", 2)));
        for (int number = 1; number <= 5; number++) {
            submit(customer(number), "Done");
        }
        List<Callable<Integer>> calls = submissions(quest).get("content").valueStream()
                .<Callable<Integer>>map(row -> () -> statusOf(decision(quest, row, "APPROVED", null)))
                .toList();

        List<Integer> results = together(calls);

        assertThat(Collections.frequency(results, 200)).isEqualTo(2);
        assertThat(Collections.frequency(results, 409)).isEqualTo(3);
        assertThat(count("bonus_entries")).isEqualTo(2);
        mvc.perform(get("/activity/quests/cosplay"))
                .andExpect(jsonPath("$.data.quest.phase").value("FULL"))
                .andExpect(jsonPath("$.data.quest.remaining").value(0));
        assertThat(submit(customer(6), "Late")).isEqualTo(409);
    }

    @Test
    void aRejectedAnswerNamesItsReasonAndCanBeSentAgain() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        User user = customer(1);
        submit(user, "Blurred");
        JsonNode first = only(quest);
        assertThat(statusOf(decision(quest, first, "REJECTED", " "))).isEqualTo(400);
        data(decision(quest, first, "REJECTED", "The photo is blurred"), 200);
        mvc.perform(by(user, get(SUBMISSION)))
                .andExpect(jsonPath("$.data.status").value("REJECTED"))
                .andExpect(jsonPath("$.data.reason").value("The photo is blurred"));

        assertThat(submit(user, "Sharp")).isEqualTo(201);

        assertThat(statusOf(decision(quest, first, "APPROVED", null))).isEqualTo(409);
        mvc.perform(by(user, get(SUBMISSION)))
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andExpect(jsonPath("$.data.reason").doesNotExist());
        data(decision(quest, only(quest), "APPROVED", null), 200);
        assertThat(balance(user)).isEqualTo("5.00");
    }

    @Test
    void aWrongApprovalIsTakenBackWithANewEntryAndCanBeRepeated() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", 1)));
        User user = customer(1);
        submit(user, "Done");
        data(decision(quest, only(quest), "APPROVED", null), 200);
        JsonNode approved = only(quest);
        programme(false);

        data(decision(quest, approved, "REJECTED", "Someone else's photo"), 200);

        assertThat(statusOf(decision(quest, approved, "REJECTED", "Twice"))).isEqualTo(409);
        assertThat(balance(user)).isEqualTo("0.00");
        assertThat(count("bonus_entries")).isEqualTo(2);
        assertThat(approvedCount()).isZero();
        programme(true);
        data(decision(quest, only(quest), "APPROVED", null), 200);
        assertThat(balance(user)).isEqualTo("5.00");
        assertThat(count("bonus_entries")).isEqualTo(3);
    }

    @Test
    void theRewardIsTheOneShownWhenTheAnswerWasSent() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        User user = customer(1);
        submit(user, "Done");
        data(as(Role.ADMIN, body(put(QUESTS + "/" + quest), changed("1", null, 0))), 200);

        data(decision(quest, only(quest), "APPROVED", null), 200);

        assertThat(balance(user)).isEqualTo("5.00");
    }

    @Test
    void nothingIsApprovedWhileTheProgrammeIsOff() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        User user = customer(1);
        submit(user, "Done");
        programme(false);

        assertThat(statusOf(decision(quest, only(quest), "APPROVED", null))).isEqualTo(409);

        assertThat(only(quest).get("status").asString()).isEqualTo("PENDING");
        assertThat(approvedCount()).isZero();
        assertThat(balance(user)).isEqualTo("0.00");
    }

    @Test
    void answersAreTakenOnlyWhileTheQuestIsOpen() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        User user = customer(1);
        mvc.perform(body(post(SUBMISSION), Map.of("answer", "Done"))).andExpect(status().isUnauthorized());
        assertThat(submit(user, " ")).isEqualTo(400);

        shift("quests", "opens_at", quest, 1);
        assertThat(submit(user, "Early")).isEqualTo(409);
        shift("quests", "opens_at", quest, -3);
        shift("quests", "closes_at", quest, -1);
        assertThat(submit(user, "Late")).isEqualTo(409);
        jdbc.update("update quests set active = false");
        assertThat(submit(user, "Hidden")).isEqualTo(404);
        mvc.perform(get("/activity/quests")).andExpect(jsonPath("$.data.totalElements").value(0));
    }

    @Test
    void staffReviewButOnlyAdminsSetRewards() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        submit(customer(1), "Done");

        assertThat(statusOf(as(Role.STAFF, body(post(QUESTS), quest("500", null))))).isEqualTo(403);
        assertThat(statusOf(as(Role.STAFF, body(put(QUESTS + "/" + quest), quest("500", null))))).isEqualTo(403);
        assertThat(statusOf(as(Role.STAFF, delete(QUESTS + "/" + quest)))).isEqualTo(403);
        assertThat(statusOf(as(Role.STAFF, body(patch(path(quest, only(quest))), choice(only(quest), "APPROVED", null)))))
                .isEqualTo(200);
        assertThat(statusOf(
                        as(Role.STAFF, body(patch(path(quest, only(quest))), choice(only(quest), "REJECTED", "Copied")))))
                .isEqualTo(200);
        assertThat(count("bonus_entries")).isEqualTo(2);
    }

    @Test
    void nobodyReviewsTheirOwnAnswer() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        User worker = customer(1);
        submit(worker, "Done");
        jdbc.update("update users set role = 'STAFF' where id = ?", worker.getId());
        String token = "Bearer " + accessToken(worker.getId(), Role.STAFF);

        assertThat(statusOf(body(patch(path(quest, only(quest))), choice(only(quest), "APPROVED", null))
                        .header(HttpHeaders.AUTHORIZATION, token)))
                .isEqualTo(409);

        assertThat(balance(worker)).isEqualTo("0.00");
    }

    @Test
    void questsAreValidatedAndKeptWhileTheyHaveAnswers() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", 2)));
        for (String reward : List.of("0", "-1", "1.005", "10000")) {
            assertThat(statusOf(as(Role.ADMIN, body(post(QUESTS), quest(reward, null))))).isEqualTo(400);
        }
        Map<String, Object> backwards = quest("5", null);
        backwards.put("closesAt", in(-5).toString());
        assertThat(statusOf(as(Role.ADMIN, body(post(QUESTS), backwards)))).isEqualTo(400);

        for (int number = 1; number <= 2; number++) {
            submit(customer(number), "Done");
        }
        for (JsonNode row : submissions(quest).get("content")) {
            data(decision(quest, row, "APPROVED", null), 200);
        }
        assertThat(statusOf(as(Role.ADMIN, body(put(QUESTS + "/" + quest), changed("5", 1, 0))))).isEqualTo(400);
        assertThat(statusOf(as(Role.ADMIN, delete(QUESTS + "/" + quest)))).isEqualTo(409);
    }

    @Test
    void answersAreSearchedFilteredAndCounted() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        submit(customer(1), "Naruto şəkli");
        submit(customer(2), "https://example.com/photo_1");

        assertThat(found(quest, "q", "https://example.com/photo_1")).isEqualTo(1);
        assertThat(found(quest, "q", "photoX1")).isZero();
        assertThat(found(quest, "q", "?")).isZero();
        assertThat(found(quest, "q", "sekli")).isEqualTo(1);
        assertThat(found(quest, "q", "0000002")).isEqualTo(1);
        assertThat(found(quest, "status", "APPROVED")).isZero();
        mvc.perform(as(Role.STAFF, get(QUESTS))).andExpect(jsonPath("$.data[0].pendingCount").value(2));
        mvc.perform(as(Role.STAFF, get(QUESTS + "/" + UUID.randomUUID() + "/submissions")))
                .andExpect(status().isNotFound());
    }

    @Test
    void anOldFormDoesNotRestoreAnOldReward() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        submit(customer(1), "Done");
        data(decision(quest, only(quest), "APPROVED", null), 200);

        assertThat(data(as(Role.ADMIN, body(put(QUESTS + "/" + quest), changed("1", null, 0))), 200)
                        .get("revision")
                        .asInt())
                .isEqualTo(1);

        assertThat(statusOf(as(Role.ADMIN, body(put(QUESTS + "/" + quest), changed("5", null, 0))))).isEqualTo(409);
        assertThat(statusOf(as(Role.ADMIN, body(put(QUESTS + "/" + quest), quest("5", null))))).isEqualTo(400);
        mvc.perform(get("/activity/quests/cosplay")).andExpect(jsonPath("$.data.quest.reward").value("1.00"));
    }

    @Test
    void aHiddenQuestKeepsTheCustomersOwnAnswer() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        User user = customer(1);
        submit(user, "Done");
        data(decision(quest, only(quest), "REJECTED", "Too dark"), 200);
        jdbc.update("update quests set active = false");

        mvc.perform(by(user, get("/me/quest-submissions")))
                .andExpect(jsonPath("$.data.content[0].available").value(false))
                .andExpect(jsonPath("$.data.content[0].submission.reason").value("Too dark"));
        assertThat(submit(user, "Again")).isEqualTo(404);
    }

    @Test
    void openQuestsThatEndSoonestComeFirst() throws Exception {
        for (Object[] row : new Object[][] {
            {"ended", -9, -5, null}, {"later", -9, 9, null}, {"upcoming", 1, 3, null}, {"soon", -9, 2, null}, {"full", -9, 1, 1}
        }) {
            Map<String, Object> quest = quest("5", (Integer) row[3]);
            quest.put("slug", row[0]);
            quest.put("opensAt", in((Integer) row[1]).toString());
            quest.put("closesAt", in((Integer) row[2]).toString());
            create(QUESTS, quest);
        }
        jdbc.update("update quests set approved_count = 1 where slug = 'full'");

        List<String> slugs = data(get("/activity/quests"), 200).get("content").valueStream()
                .map(quest -> quest.get("slug").asString())
                .toList();

        assertThat(slugs).containsExactly("soon", "later", "upcoming", "full", "ended");
        assertThat(data(get("/activity/quests").param("size", "2").param("page", "1"), 200)
                        .get("content")
                        .get(0)
                        .get("slug")
                        .asString())
                .isEqualTo("upcoming");
    }

    @Test
    void aSpentBonusIsTakenBackOnceByReviewersAtTheSameMoment() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        User user = customer(1);
        submit(user, "Done");
        data(decision(quest, only(quest), "APPROVED", null), 200);
        programme(true, "100");
        loyalty.spend(user.getId(), UUID.randomUUID(), new BigDecimal("4"), new BigDecimal("4"));
        JsonNode approved = only(quest);

        List<Integer> results = together(Collections.nCopies(
                6, () -> statusOf(decision(quest, approved, "REJECTED", "Copied"))));

        assertThat(Collections.frequency(results, 200)).isEqualTo(1);
        assertThat(Collections.frequency(results, 409)).isEqualTo(5);
        assertThat(balance(user)).isEqualTo("-4.00");
        assertThat(approvedCount()).isZero();
    }

    @Test
    void everyChangeIsInTheAuditLog() throws Exception {
        UUID quest = id(create(QUESTS, quest("5", null)));
        data(as(Role.ADMIN, body(put(QUESTS + "/" + quest), changed("6", null, 0))), 200);
        submit(customer(1), "Done");
        data(decision(quest, only(quest), "REJECTED", "Too dark"), 200);
        jdbc.update("delete from quest_submissions");
        assertThat(statusOf(as(Role.ADMIN, delete(QUESTS + "/" + quest)))).isEqualTo(200);

        assertThat(jdbc.queryForList(
                        "select action from audit_logs where action like 'QUEST%' order by created_at", String.class))
                .containsExactly("QUEST_CREATE", "QUEST_UPDATE", "QUEST_SUBMISSION_STATUS", "QUEST_DELETE");
    }

    private static Map<String, Object> changed(String reward, Integer maxWinners, int revision) {
        Map<String, Object> quest = quest(reward, maxWinners);
        quest.put("revision", revision);
        return quest;
    }

    private static Map<String, Object> quest(String reward, Integer maxWinners) {
        Map<String, Object> quest = new HashMap<>();
        quest.put("title", text("Cosplay"));
        quest.put("description", text("Description"));
        quest.put("slug", "cosplay");
        quest.put("accent", "cobalt");
        quest.put("reward", reward);
        quest.put("opensAt", in(-2).toString());
        quest.put("closesAt", in(2).toString());
        quest.put("maxWinners", maxWinners);
        quest.put("active", true);
        return quest;
    }

    private void programme(boolean active) throws Exception {
        programme(active, "0");
    }

    private void programme(boolean active, String maxSpendPercent) throws Exception {
        data(
                as(
                        Role.ADMIN,
                        body(
                                put("/admin/loyalty/rules"),
                                Map.of(
                                        "active", active,
                                        "earnPercent", "0",
                                        "maxSpendPercent", maxSpendPercent,
                                        "minSpendTotal", "0",
                                        "referrerBonus", "0",
                                        "refereeBonus", "0",
                                        "ranks", List.of()))),
                200);
    }

    private int submit(User user, String answer) throws Exception {
        return statusOf(by(user, body(post(SUBMISSION), Map.of("answer", answer))));
    }

    private int statusOf(MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request).andReturn().getResponse().getStatus();
    }

    private JsonNode submissions(UUID quest) throws Exception {
        return data(as(Role.STAFF, get(QUESTS + "/" + quest + "/submissions")), 200);
    }

    private JsonNode only(UUID quest) throws Exception {
        JsonNode rows = submissions(quest).get("content");
        assertThat(rows.size()).isEqualTo(1);
        return rows.get(0);
    }

    private int found(UUID quest, String parameter, String value) throws Exception {
        return data(as(Role.STAFF, get(QUESTS + "/" + quest + "/submissions").param(parameter, value)), 200)
                .get("totalElements")
                .asInt();
    }

    private MockHttpServletRequestBuilder decision(UUID quest, JsonNode submission, String status, String reason) {
        return as(Role.ADMIN, body(patch(path(quest, submission)), choice(submission, status, reason)));
    }

    private static String path(UUID quest, JsonNode submission) {
        return QUESTS + "/" + quest + "/submissions/" + submission.get("id").asString() + "/status";
    }

    private static Map<String, Object> choice(JsonNode submission, String status, String reason) {
        Map<String, Object> choice = new HashMap<>();
        choice.put("status", status);
        choice.put("revision", submission.get("revision").asInt());
        choice.put("reason", reason);
        return choice;
    }

    private String balance(User user) {
        return loyalty.standing(user.getId()).balance().toPlainString();
    }

    private int approvedCount() {
        Integer total = jdbc.queryForObject("select approved_count from quests", Integer.class);
        return total == null ? 0 : total;
    }
}
