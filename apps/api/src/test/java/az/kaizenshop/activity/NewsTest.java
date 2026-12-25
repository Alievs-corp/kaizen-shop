package az.kaizenshop.activity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class NewsTest extends ActivityTest {

    @Test
    void onlyPublishedPostsAreShownNewestFirstInTheRequestedLanguage() throws Exception {
        create(NEWS, news("Old", in(-5)));
        create(NEWS, news("Fresh", in(-1)));
        create(NEWS, news("Scheduled", in(5)));
        Map<String, Object> hidden = news("Hidden", in(-1));
        hidden.put("active", false);
        create(NEWS, hidden);

        mvc.perform(get("/activity/news").header("Accept-Language", "en"))
                .andExpect(jsonPath("$.data.content[*].title", contains("Fresh en", "Old en")));
        mvc.perform(get("/activity/news/fresh").header("Accept-Language", "ru"))
                .andExpect(jsonPath("$.data.body").value("Body ru"));
        mvc.perform(get("/activity/news/scheduled")).andExpect(status().isNotFound());
        mvc.perform(get("/activity/news/hidden")).andExpect(status().isNotFound());
        mvc.perform(as(Role.STAFF, get(NEWS))).andExpect(jsonPath("$.data", hasSize(4)));
    }

    @Test
    void staffEditAndDeletePostsAndEveryChangeIsAudited() throws Exception {
        Map<String, Object> content = news("Fresh", in(-1));
        UUID id = id(create(NEWS, content));
        content.put("title", Map.of("az", "Yeni", "ru", "", "en", ""));

        mvc.perform(as(Role.STAFF, body(put(NEWS + "/" + id), content)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.slug").value("yeni"));
        mvc.perform(get("/activity/news/yeni").header("Accept-Language", "en"))
                .andExpect(jsonPath("$.data.post.title").value("Yeni"));
        mvc.perform(as(Role.STAFF, delete(NEWS + "/" + id))).andExpect(status().isOk());

        assertThat(count("news_posts")).isZero();
        assertThat(jdbc.queryForList("select action from audit_logs order by created_at", String.class))
                .containsExactly("NEWS_CREATE", "NEWS_UPDATE", "NEWS_DELETE");
    }
}
