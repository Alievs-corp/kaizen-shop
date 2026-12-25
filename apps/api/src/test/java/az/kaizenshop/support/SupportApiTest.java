package az.kaizenshop.support;

import static org.hamcrest.Matchers.nullValue;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserRepository;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class SupportApiTest extends ApiTest {

    @Autowired
    private UserRepository users;

    private UUID aylin;
    private UUID murad;
    private UUID staff;

    @BeforeEach
    void seed() {
        aylin = user("+994501112233", "Aylin", Role.CUSTOMER);
        murad = user("+994502223344", "Murad", Role.CUSTOMER);
        staff = user("+994503334455", "Leyla", Role.STAFF);
    }

    @Test
    void customersReadAndWriteOnlyTheirOwnConversations() throws Exception {
        String own = start(aylin, "Sifarişim haradadır?");
        String message = lastMessage(own);

        mvc.perform(by(murad, get("/support/conversations/" + own + "/messages"))).andExpect(status().isNotFound());
        write(murad, own).andExpect(status().isNotFound());
        mvc.perform(by(murad, body(post("/support/conversations/" + own + "/read"), Map.of("messageId", message))))
                .andExpect(status().isNotFound());
        mvc.perform(by(murad, get("/support/conversations"))).andExpect(jsonPath("$.data.content").isEmpty());
        mvc.perform(get("/support/conversations/" + own + "/messages")).andExpect(status().isUnauthorized());
        mvc.perform(get("/support/conversations")).andExpect(status().isUnauthorized());

        mvc.perform(by(aylin, get("/support/conversations/" + own + "/messages")))
                .andExpect(jsonPath("$.data.content.length()").value(1))
                .andExpect(jsonPath("$.data.content[0].text").value("Sifarişim haradadır?"));
        assertThat(count("support_messages")).isEqualTo(1);
    }

    @Test
    void aReplyMovesTheConversationOnAndCountsAsUnreadUntilOpened() throws Exception {
        String id = start(aylin, "Sual");

        mvc.perform(by(staff, get("/admin/support/conversations").param("unread", "true")))
                .andExpect(jsonPath("$.data.content[0].unreadCount").value(1))
                .andExpect(jsonPath("$.data.content[0].status").value("OPEN"))
                .andExpect(jsonPath("$.data.content[0].customer.phone").value("+994501112233"));
        mvc.perform(by(staff, body(post(admin(id) + "/read"), Map.of("messageId", lastMessage(id)))))
                .andExpect(status().isOk());
        mvc.perform(by(staff, get("/admin/support/conversations").param("unread", "true")))
                .andExpect(jsonPath("$.data.content").isEmpty());

        mvc.perform(by(staff, body(post(admin(id) + "/messages"), Map.of("text", "Cavab"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.sender.name").value("Leyla"));
        mvc.perform(by(staff, get(admin(id))))
                .andExpect(jsonPath("$.data.status").value("WAITING"))
                .andExpect(jsonPath("$.data.assignee.name").value("Leyla"));

        mvc.perform(by(aylin, get("/support/conversations")))
                .andExpect(jsonPath("$.data.content[0].unreadCount").value(1))
                .andExpect(jsonPath("$.data.content[0].lastMessage").value("Cavab"));
        mvc.perform(by(
                        aylin,
                        body(post("/support/conversations/" + id + "/read"), Map.of("messageId", lastMessage(id)))))
                .andExpect(status().isOk());
        mvc.perform(by(aylin, get("/support/conversations")))
                .andExpect(jsonPath("$.data.content[0].unreadCount").value(0));

        mvc.perform(by(staff, body(patch(admin(id) + "/status"), Map.of("status", "CLOSED"))))
                .andExpect(jsonPath("$.data.status").value("CLOSED"));
        write(aylin, id).andExpect(status().isCreated());
        mvc.perform(by(staff, get(admin(id)))).andExpect(jsonPath("$.data.status").value("OPEN"));
    }

    @Test
    void assignsOnlyActiveStaffAndFiltersByAssignee() throws Exception {
        String id = start(aylin, "Sual");

        mvc.perform(by(staff, body(put(admin(id) + "/assignee"), Map.of("assigneeId", murad))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.assigneeId").exists());
        mvc.perform(by(staff, get("/admin/support/conversations").param("assignee", "none")))
                .andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(by(staff, body(put(admin(id) + "/assignee"), Map.of("assigneeId", staff))))
                .andExpect(jsonPath("$.data.assignee.name").value("Leyla"));
        mvc.perform(by(staff, get("/admin/support/conversations").param("assignee", "me")))
                .andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(by(staff, body(put(admin(id) + "/assignee"), Map.of())))
                .andExpect(jsonPath("$.data.assignee").value(nullValue()));
        mvc.perform(by(staff, get("/admin/support/staff"))).andExpect(jsonPath("$.data.length()").value(1));
        assertThat(count("audit_logs")).isEqualTo(2);
    }

    @Test
    void searchesByNamePhoneAndMessage() throws Exception {
        start(aylin, "Kuryer gəlmədi");
        start(murad, "Ölçü səhvdir");

        Map<String, String> searches =
                Map.of("aylın", "Aylin", "222 33 44", "Murad", "GƏLMƏDİ", "Aylin", "olcu", "Murad");
        for (Map.Entry<String, String> search : searches.entrySet()) {
            mvc.perform(by(staff, get("/admin/support/conversations").param("q", search.getKey())))
                    .andExpect(jsonPath("$.data.totalElements").value(1))
                    .andExpect(jsonPath("$.data.content[0].customer.name").value(search.getValue()));
        }
    }

    @Test
    void keepsMarkupAsTextAndDropsInvisibleCharacters() throws Exception {
        String id = start(aylin, "  <b>=1+1</b>\u202Etxt\b\nikinci  ");

        mvc.perform(by(aylin, get("/support/conversations/" + id + "/messages")))
                .andExpect(jsonPath("$.data.content[0].text").value("<b>=1+1</b>txt\nikinci"));
        mvc.perform(by(aylin, body(post("/support/conversations"), Map.of("text", "\u200B\u202E"))))
                .andExpect(status().isBadRequest());
        mvc.perform(by(aylin, body(post("/support/conversations"), Map.of("text", "a".repeat(2001)))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void limitsConversationsAndMessages() throws Exception {
        String id = start(aylin, "Sual");
        for (int i = 1; i < SupportService.MAX_CONVERSATIONS_PER_DAY; i++) {
            start(aylin, "Yeni");
        }
        mvc.perform(by(aylin, body(post("/support/conversations"), Map.of("text", "Artıq"))))
                .andExpect(status().isTooManyRequests());

        for (int i = SupportService.MAX_CONVERSATIONS_PER_DAY + 1; i < SupportService.MAX_MESSAGES; i++) {
            write(aylin, id).andExpect(status().isCreated());
        }
        write(aylin, id).andExpect(status().isTooManyRequests());
        assertThat(count("support_conversations")).isEqualTo(SupportService.MAX_CONVERSATIONS_PER_DAY);
    }

    private ResultActions write(UUID userId, String id) throws Exception {
        return mvc.perform(
                by(userId, body(post("/support/conversations/" + id + "/messages"), Map.of("text", "Salam"))));
    }

    private String start(UUID userId, String text) throws Exception {
        String response = mvc.perform(by(userId, body(post("/support/conversations"), Map.of("text", text))))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return json.readTree(response).get("data").get("id").asString();
    }

    private String lastMessage(String conversationId) {
        return jdbc.queryForObject(
                "select id from support_messages where conversation_id = ? order by created_at desc limit 1",
                String.class,
                UUID.fromString(conversationId));
    }

    private static String admin(String id) {
        return "/admin/support/conversations/" + id;
    }

    private UUID user(String phone, String name, Role role) {
        User user = new User();
        user.setPhone(phone);
        user.setName(name);
        user.setRole(role);
        return users.save(user).getId();
    }

    private MockHttpServletRequestBuilder by(UUID userId, MockHttpServletRequestBuilder request) {
        Role role = userId.equals(staff) ? Role.STAFF : Role.CUSTOMER;
        return request.header(
                HttpHeaders.AUTHORIZATION, "Bearer " + jwt.issueAccess(userId, role).token());
    }
}
