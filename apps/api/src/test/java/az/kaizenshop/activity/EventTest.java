package az.kaizenshop.activity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

class EventTest extends ActivityTest {

    private static final String REGISTRATION = "/activity/events/anime-meetup/registration";

    @Test
    void registrationsNeverExceedTheCapacityUnderConcurrency() throws Exception {
        UUID id = id(create(EVENTS, event("Anime Meetup", 3)));
        List<Callable<Integer>> calls = IntStream.range(0, 8)
                .mapToObj(this::customer)
                .map(user -> (Callable<Integer>) () -> registrationStatus(user))
                .toList();

        List<Integer> results = together(calls);

        assertThat(Collections.frequency(results, 200)).isEqualTo(3);
        assertThat(Collections.frequency(results, 409)).isEqualTo(5);
        assertThat(count("event_registrations")).isEqualTo(3);
        assertThat(registeredCount(id)).isEqualTo(3);
        mvc.perform(get("/activity/events/anime-meetup"))
                .andExpect(jsonPath("$.data.event.remaining").value(0))
                .andExpect(jsonPath("$.data.event.registration").value("FULL"));
    }

    @Test
    void oneCustomerTakesOnePlaceHoweverOftenTheyRegister() throws Exception {
        UUID id = id(create(EVENTS, event("Anime Meetup", 3)));
        User user = customer(1);

        List<Integer> results = together(Collections.nCopies(6, () -> registrationStatus(user)));

        assertThat(results).containsOnly(200);
        assertThat(count("event_registrations")).isEqualTo(1);
        assertThat(registeredCount(id)).isEqualTo(1);
    }

    @Test
    void cancellingFreesThePlaceForSomeoneElse() throws Exception {
        create(EVENTS, event("Anime Meetup", 1));
        User first = customer(1);
        User second = customer(2);
        assertThat(registrationStatus(first)).isEqualTo(200);
        assertThat(registrationStatus(second)).isEqualTo(409);

        mvc.perform(by(first, delete(REGISTRATION)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.registered").value(false));
        mvc.perform(by(first, delete(REGISTRATION))).andExpect(status().isOk());

        assertThat(registrationStatus(second)).isEqualTo(200);
        mvc.perform(by(second, get(REGISTRATION))).andExpect(jsonPath("$.data.registered").value(true));
        mvc.perform(by(second, get("/me/event-registrations")))
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.content[0].event.slug").value("anime-meetup"));
        mvc.perform(by(first, get("/me/event-registrations"))).andExpect(jsonPath("$.data.content", hasSize(0)));
    }

    @Test
    void closedCancelledAndHiddenEventsTakeNoRegistrations() throws Exception {
        UUID id = id(create(EVENTS, event("Anime Meetup", null)));
        User user = customer(1);
        assertThat(registrationStatus(user)).isEqualTo(200);

        shift("activity_events", "registration_closes_at", id, -1);
        mvc.perform(by(customer(2), put(REGISTRATION)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Registration is closed"));

        shift("activity_events", "starts_at", id, -1);
        mvc.perform(by(user, delete(REGISTRATION)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Event has started"));

        jdbc.update("update activity_events set cancelled = true");
        mvc.perform(by(customer(2), put(REGISTRATION)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Event is cancelled"));

        jdbc.update("update activity_events set active = false");
        mvc.perform(by(customer(2), put(REGISTRATION))).andExpect(status().isNotFound());
        mvc.perform(get("/activity/events/anime-meetup")).andExpect(status().isNotFound());
        mvc.perform(put(REGISTRATION)).andExpect(status().isUnauthorized());
        mvc.perform(get(REGISTRATION)).andExpect(status().isUnauthorized());
    }

    @Test
    void upcomingAndPastEventsAreListedApartInTheRequestedLanguage() throws Exception {
        create(EVENTS, event("Later", null));
        UUID sooner = id(create(EVENTS, event("Sooner", null)));
        shift("activity_events", "starts_at", sooner, 1);
        UUID past = id(create(EVENTS, event("Past", null)));
        shift("activity_events", "ends_at", past, -1);

        mvc.perform(get("/activity/events").header("Accept-Language", "ru"))
                .andExpect(jsonPath("$.data.content[*].title", contains("Sooner ru", "Later ru")));
        mvc.perform(get("/activity/events").param("past", "true"))
                .andExpect(jsonPath("$.data.content[*].title", contains("Past")));
    }

    @Test
    void staffManageEventsAndEveryChangeIsAudited() throws Exception {
        Map<String, Object> content = event("Anime Meetup", 5);
        UUID id = id(create(EVENTS, content));
        customer(1);
        registrationStatus(customer(1));
        registrationStatus(customer(2));

        content.put("capacity", 1);
        mvc.perform(as(Role.STAFF, body(put(EVENTS + "/" + id), content)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.capacity").value("Must not be below the number registered"));
        content.put("capacity", 2);
        mvc.perform(as(Role.STAFF, body(put(EVENTS + "/" + id), content)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.registeredCount").value(2));
        mvc.perform(as(Role.STAFF, get(EVENTS + "/" + id + "/registrations")))
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andExpect(jsonPath("$.data[0].phone").value("+994500000001"));
        mvc.perform(as(Role.STAFF, delete(EVENTS + "/" + id))).andExpect(status().isConflict());

        jdbc.update("delete from event_registrations");
        mvc.perform(as(Role.STAFF, delete(EVENTS + "/" + id))).andExpect(status().isOk());
        assertThat(jdbc.queryForList("select action from audit_logs order by created_at", String.class))
                .containsExactly("EVENT_CREATE", "EVENT_UPDATE", "EVENT_DELETE");
    }

    @Test
    void datesAndSlugsAreChecked() throws Exception {
        create(EVENTS, event("Anime Meetup", null));
        Map<String, Object> content = event("Anime Meetup", null);
        content.put("slug", "anime-meetup");
        mvc.perform(as(Role.ADMIN, body(post(EVENTS), content))).andExpect(status().isConflict());

        content.remove("slug");
        assertThat(create(EVENTS, content).get("slug").asString()).isEqualTo("anime-meetup-2");

        content.put("endsAt", content.get("startsAt"));
        mvc.perform(as(Role.ADMIN, body(post(EVENTS), content)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.endsAt").value("Must be after the start"));

        content.put("endsAt", in(60).toString());
        content.put("registrationClosesAt", in(55).toString());
        mvc.perform(as(Role.ADMIN, body(post(EVENTS), content)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.registrationClosesAt").value("Must not be after the start"));
    }

    private int registrationStatus(User user) throws Exception {
        return mvc.perform(by(user, put(REGISTRATION))).andReturn().getResponse().getStatus();
    }

    private int registeredCount(UUID id) {
        Integer registered =
                jdbc.queryForObject("select registered_count from activity_events where id = ?", Integer.class, id);
        return registered == null ? 0 : registered;
    }
}
