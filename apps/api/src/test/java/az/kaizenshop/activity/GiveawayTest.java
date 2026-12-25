package az.kaizenshop.activity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class GiveawayTest extends ActivityTest {

    private static final String ENTRY = "/activity/giveaways/figure/entry";

    @Test
    void aCustomerEntersOnceEvenUnderConcurrency() throws Exception {
        create(GIVEAWAYS, giveaway("Figure", "GIVEAWAY", 1));
        User user = customer(1);

        List<Integer> results = together(Collections.nCopies(6, () -> entryStatus(user, "")));

        assertThat(Collections.frequency(results, 201)).isEqualTo(1);
        assertThat(Collections.frequency(results, 409)).isEqualTo(5);
        assertThat(count("giveaway_entries")).isEqualTo(1);
        assertThat(jdbc.queryForObject("select entry_count from giveaways", Integer.class)).isEqualTo(1);
    }

    @Test
    void entriesAreTakenOnlyWhileTheGiveawayIsOpen() throws Exception {
        UUID id = id(create(GIVEAWAYS, giveaway("Figure", "GIVEAWAY", 1)));

        shift("giveaways", "opens_at", id, 1);
        assertThat(entryStatus(customer(1), "")).isEqualTo(409);
        shift("giveaways", "opens_at", id, -3);
        shift("giveaways", "closes_at", id, -1);
        assertThat(entryStatus(customer(1), "")).isEqualTo(409);
        mvc.perform(get("/activity/giveaways/figure"))
                .andExpect(jsonPath("$.data.giveaway.phase").value("CLOSED"));

        jdbc.update("update giveaways set active = false");
        assertThat(entryStatus(customer(1), "")).isEqualTo(404);
        mvc.perform(body(post(ENTRY), Map.of())).andExpect(status().isUnauthorized());
    }

    @Test
    void theDrawIsRecordedOnceAndCanBeRepeatedFromItsSeed() throws Exception {
        UUID id = id(create(GIVEAWAYS, giveaway("Figure", "GIVEAWAY", 2)));
        for (int number = 1; number <= 6; number++) {
            assertThat(entryStatus(customer(number), "")).isEqualTo(201);
        }
        assertThat(drawStatus(id)).isEqualTo(409);
        shift("giveaways", "closes_at", id, -1);

        List<Integer> results = together(Collections.nCopies(4, () -> drawStatus(id)));

        assertThat(Collections.frequency(results, 200)).isEqualTo(1);
        assertThat(Collections.frequency(results, 409)).isEqualTo(3);
        assertThat(count("giveaway_draws")).isEqualTo(1);

        JsonNode recorded = data(as(Role.STAFF, get(GIVEAWAYS + "/" + id + "/entries")), 200);
        String seed = recorded.at("/draw/seed").asString();
        List<String> winners = recorded.at("/draw/winners").valueStream().map(JsonNode::asString).toList();
        List<String> repeated = recorded.get("entries").valueStream()
                .map(entry -> entry.get("id").asString())
                .sorted(Comparator.comparing(entry -> sha256(seed + ":" + entry)))
                .limit(2)
                .toList();
        assertThat(winners).hasSize(2).containsExactlyInAnyOrderElementsOf(repeated);
        assertThat(recorded.at("/draw/entryCount").asInt()).isEqualTo(6);

        String audited = jdbc.queryForObject(
                "select after_json from audit_logs where action = 'GIVEAWAY_DRAW'", String.class);
        assertThat(audited).contains(seed).contains(winners);
        assertThat(jdbc.queryForObject("select count(*) from giveaway_entries where won", Integer.class))
                .isEqualTo(2);
    }

    @Test
    void customersSeeTheirOwnResultOnlyAfterTheDraw() throws Exception {
        UUID id = id(create(GIVEAWAYS, giveaway("Figure", "GIVEAWAY", 1)));
        User user = customer(1);
        mvc.perform(by(user, get(ENTRY))).andExpect(jsonPath("$.data.entered").value(false));
        entryStatus(user, "");
        mvc.perform(by(user, get(ENTRY))).andExpect(jsonPath("$.data.result").value("PENDING"));

        shift("giveaways", "closes_at", id, -1);
        assertThat(drawStatus(id)).isEqualTo(200);

        mvc.perform(by(user, get(ENTRY))).andExpect(jsonPath("$.data.result").value("WON"));
        mvc.perform(by(user, get("/me/giveaway-entries")))
                .andExpect(jsonPath("$.data.content[0].result").value("WON"));
    }

    @Test
    void staffChooseTheWinnersOfAContest() throws Exception {
        UUID id = id(create(GIVEAWAYS, giveaway("Figure", "CONTEST", 1)));
        assertThat(entryStatus(customer(1), " ")).isEqualTo(400);
        assertThat(entryStatus(customer(1), "First")).isEqualTo(201);
        assertThat(entryStatus(customer(2), "Second")).isEqualTo(201);
        shift("giveaways", "closes_at", id, -1);
        JsonNode entries = data(as(Role.STAFF, get(GIVEAWAYS + "/" + id + "/entries")), 200).get("entries");
        String first = entries.at("/0/id").asString();
        String second = entries.at("/1/id").asString();
        assertThat(entries.at("/1/answer").asString()).isEqualTo("Second");

        assertDrawRejected(id, List.of(), "Choose the winners");
        assertDrawRejected(id, List.of(first, second), "Too many winners");
        assertDrawRejected(id, List.of(UUID.randomUUID().toString()), "Entry not found");

        mvc.perform(as(Role.STAFF, body(post(GIVEAWAYS + "/" + id + "/draw"), Map.of("entryIds", List.of(second)))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.draw.seed").isEmpty())
                .andExpect(jsonPath("$.data.draw.winners[0]").value(second))
                .andExpect(jsonPath("$.data.entries[1].won").value(true));
    }

    @Test
    void aGiveawayIsLockedAfterTheDrawAndKeptOnceItHasEntries() throws Exception {
        Map<String, Object> content = giveaway("Figure", "GIVEAWAY", 1);
        UUID id = id(create(GIVEAWAYS, content));
        shift("giveaways", "closes_at", id, -1);
        assertThat(drawStatus(id)).isEqualTo(409);
        shift("giveaways", "closes_at", id, 1);
        entryStatus(customer(1), "");

        mvc.perform(as(Role.ADMIN, delete(GIVEAWAYS + "/" + id))).andExpect(status().isConflict());
        content.put("kind", "CONTEST");
        mvc.perform(as(Role.ADMIN, body(put(GIVEAWAYS + "/" + id), content)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.kind").value("Must not change after the first entry"));

        shift("giveaways", "closes_at", id, -1);
        assertThat(drawStatus(id)).isEqualTo(200);
        content.put("kind", "GIVEAWAY");
        mvc.perform(as(Role.ADMIN, body(put(GIVEAWAYS + "/" + id), content))).andExpect(status().isConflict());
    }

    private void assertDrawRejected(UUID id, List<String> entryIds, String message) throws Exception {
        mvc.perform(as(Role.STAFF, body(post(GIVEAWAYS + "/" + id + "/draw"), Map.of("entryIds", entryIds))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.entryIds").value(message));
    }

    private int entryStatus(User user, String answer) throws Exception {
        return mvc.perform(by(user, body(post(ENTRY), Map.of("answer", answer))))
                .andReturn()
                .getResponse()
                .getStatus();
    }

    private int drawStatus(UUID id) throws Exception {
        return mvc.perform(as(Role.STAFF, body(post(GIVEAWAYS + "/" + id + "/draw"), Map.of())))
                .andReturn()
                .getResponse()
                .getStatus();
    }

    private static String sha256(String text) {
        try {
            return HexFormat.of()
                    .formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
