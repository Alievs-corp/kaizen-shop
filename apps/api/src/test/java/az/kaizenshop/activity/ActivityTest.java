package az.kaizenshop.activity;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserService;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

abstract class ActivityTest extends ApiTest {

    protected static final String EVENTS = "/admin/activity/events";
    protected static final String GIVEAWAYS = "/admin/activity/giveaways";
    protected static final String NEWS = "/admin/activity/news";

    @Autowired
    protected UserService users;

    protected static Instant in(int hours) {
        return Instant.now().plus(Duration.ofHours(hours));
    }

    protected static Map<String, Object> text(String value) {
        return Map.of("az", value, "ru", value + " ru", "en", value + " en");
    }

    protected static Map<String, Object> event(String title, Integer capacity) {
        Map<String, Object> event = new HashMap<>();
        event.put("kind", "MEETUP");
        event.put("title", text(title));
        event.put("summary", text("Summary"));
        event.put("description", text("Description"));
        event.put("place", text("Place"));
        event.put("accent", "cobalt");
        event.put("startsAt", in(48).toString());
        event.put("endsAt", in(50).toString());
        event.put("registrationClosesAt", in(47).toString());
        event.put("capacity", capacity);
        event.put("active", true);
        event.put("cancelled", false);
        return event;
    }

    protected static Map<String, Object> giveaway(String title, String kind, int winners) {
        Map<String, Object> giveaway = new HashMap<>();
        giveaway.put("kind", kind);
        giveaway.put("title", text(title));
        giveaway.put("prize", text("Prize"));
        giveaway.put("rules", text("Rules"));
        giveaway.put("accent", "cobalt");
        giveaway.put("opensAt", in(-2).toString());
        giveaway.put("closesAt", in(2).toString());
        giveaway.put("winnerCount", winners);
        giveaway.put("active", true);
        return giveaway;
    }

    protected static Map<String, Object> news(String title, Instant publishedAt) {
        Map<String, Object> news = new HashMap<>();
        news.put("title", text(title));
        news.put("summary", text("Summary"));
        news.put("body", text("Body"));
        news.put("accent", "cobalt");
        news.put("publishedAt", publishedAt.toString());
        news.put("active", true);
        return news;
    }

    protected JsonNode create(String path, Map<String, Object> content) throws Exception {
        return data(as(Role.ADMIN, body(post(path), content)), 201);
    }

    protected JsonNode data(MockHttpServletRequestBuilder request, int expected) throws Exception {
        String response = mvc.perform(request)
                .andExpect(status().is(expected))
                .andReturn()
                .getResponse()
                .getContentAsString();
        return json.readTree(response).get("data");
    }

    protected User customer(int number) {
        return users.findOrCreateByPhone("+99450%07d".formatted(number));
    }

    protected MockHttpServletRequestBuilder by(User user, MockHttpServletRequestBuilder request) {
        return request.header(
                HttpHeaders.AUTHORIZATION,
                "Bearer " + jwt.issueAccess(user.getId(), Role.CUSTOMER).token());
    }

    protected void shift(String table, String column, UUID id, int hours) {
        jdbc.update("update " + table + " set " + column + " = ? where id = ?", in(hours).atOffset(ZoneOffset.UTC), id);
    }

    protected static UUID id(JsonNode node) {
        return UUID.fromString(node.get("id").asString());
    }

    protected static List<Integer> together(List<Callable<Integer>> calls) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        try (ExecutorService executor = Executors.newFixedThreadPool(calls.size())) {
            List<Future<Integer>> running = new ArrayList<>();
            for (Callable<Integer> call : calls) {
                running.add(executor.submit(() -> {
                    start.await();
                    return call.call();
                }));
            }
            start.countDown();
            List<Integer> results = new ArrayList<>();
            for (Future<Integer> result : running) {
                results.add(result.get());
            }
            return results;
        }
    }
}
