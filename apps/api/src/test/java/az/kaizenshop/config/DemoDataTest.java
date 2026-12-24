package az.kaizenshop.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.support.ApiTestBeans;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"local", "test"})
@Import(ApiTestBeans.class)
class DemoDataTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private List<ApplicationRunner> runners;

    @Test
    void seedsTheSlugsTheStorefrontShipsImagesFor() {
        assertThat(slugs("categories")).containsExactlyInAnyOrder(
                "fiqurlar", "geyim", "aksesuarlar", "manqa", "poster-dekor", "plus-oyuncaqlar");
        assertThat(slugs("franchises")).containsExactlyInAnyOrder(
                "neon-ronin", "sakura-protocol", "moon-blade", "sky-dragon-academy");
        assertThat(slugs("products")).containsExactlyInAnyOrder(
                "neon-ronin-figure",
                "sakura-protocol-figure",
                "ronin-hoodie",
                "dragon-academy-tee",
                "moon-blade-keychain",
                "protocol-pin-set",
                "academy-backpack",
                "ronin-mug",
                "moon-blade-manga",
                "ronin-artbook",
                "sakura-poster-set",
                "neon-sign-lamp",
                "kitsune-plush",
                "dragon-plush");
    }

    @Test
    void seedingAgainAddsNothing() throws Exception {
        List<Long> before = totals();

        for (ApplicationRunner runner : runners) {
            runner.run(new DefaultApplicationArguments());
        }

        assertThat(totals()).isEqualTo(before).containsExactly(6L, 4L, 14L, 20L, 2L, 1L);
    }

    @Test
    void servesTheDemoCatalogue() throws Exception {
        mvc.perform(get("/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(14))
                .andExpect(jsonPath("$.data.content[0].isNew").value(true));
        mvc.perform(get("/products/neon-sign-lamp")).andExpect(jsonPath("$.data.stockStatus").value("LOW_STOCK"));
        mvc.perform(get("/products/dragon-plush")).andExpect(jsonPath("$.data.stockStatus").value("OUT_OF_STOCK"));
        mvc.perform(get("/products/ronin-hoodie"))
                .andExpect(jsonPath("$.data.price").value("69.00"))
                .andExpect(jsonPath("$.data.compareAtPrice").value("79.00"))
                .andExpect(jsonPath("$.data.variants[0].name").value("S"))
                .andExpect(jsonPath("$.data.variants[3].name").value("XL"))
                .andExpect(jsonPath("$.data.imageUrl").value("/demo/products/ronin-hoodie.webp"));
        mvc.perform(get("/branches")).andExpect(jsonPath("$.data.length()").value(2));
        mvc.perform(get("/settings"))
                .andExpect(jsonPath("$.data.instagramUrl").value("https://www.instagram.com"))
                .andExpect(jsonPath("$.data.telegramUrl").value(""));
    }

    private List<String> slugs(String table) {
        return jdbc.queryForList("select slug from " + table, String.class);
    }

    private List<Long> totals() {
        return List.of("categories", "franchises", "products", "product_variants", "branches", "store_settings")
                .stream()
                .map(table -> jdbc.queryForObject("select count(*) from " + table, Long.class))
                .toList();
    }
}
