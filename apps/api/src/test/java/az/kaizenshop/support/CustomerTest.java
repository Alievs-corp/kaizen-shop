package az.kaizenshop.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserService;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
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
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

public abstract class CustomerTest extends ApiTest {

    @Autowired
    protected UserService users;

    protected static Instant in(int hours) {
        return Instant.now().plus(Duration.ofHours(hours));
    }

    protected static Map<String, Object> text(String value) {
        return Map.of("az", value, "ru", value + " ru", "en", value + " en");
    }

    protected JsonNode create(String path, Map<String, Object> content) throws Exception {
        return data(as(Role.ADMIN, body(post(path), content)), 201);
    }

    protected JsonNode data(AbstractMockHttpServletRequestBuilder<?> request, int expected) throws Exception {
        String response = mvc.perform(request)
                .andExpect(status().is(expected))
                .andReturn()
                .getResponse()
                .getContentAsString();
        return json.readTree(response).get("data");
    }

    protected User customer(int number) {
        return users.findOrCreateByPhone("+99450%07d".formatted(number), "az");
    }

    protected MockHttpServletRequestBuilder by(User user, MockHttpServletRequestBuilder request) {
        return request.header(
                HttpHeaders.AUTHORIZATION,
                "Bearer " + accessToken(user.getId(), Role.CUSTOMER));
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

    protected static int statusOf(Runnable action) {
        try {
            action.run();
            return 200;
        } catch (ApiException e) {
            return e.getStatus().value();
        }
    }
}
