package az.kaizenshop.media;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.security.Role;
import az.kaizenshop.support.ApiTest;
import com.sksamuel.scrimage.ImmutableImage;
import com.sksamuel.scrimage.webp.WebpWriter;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import javax.imageio.ImageIO;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

class AdminMediaApiTest extends ApiTest {

    @Test
    void storesOptimisedWebpVariantsWithoutEnlarging() throws Exception {
        upload(image(900, 450, "png"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.url")
                        .value(Matchers.matchesPattern("https://media\\.test/images/[0-9a-f-]{36}/1280\\.webp")));

        List<byte[]> variants = List.copyOf(mediaStorage.files().values());
        assertThat(mediaStorage.files().keySet())
                .extracting(key -> key.substring(key.lastIndexOf('/') + 1))
                .containsExactly("320.webp", "640.webp", "1280.webp");
        assertThat(variants).allSatisfy(bytes -> {
            assertThat(new String(bytes, 0, 4, StandardCharsets.US_ASCII)).isEqualTo("RIFF");
            assertThat(new String(bytes, 8, 4, StandardCharsets.US_ASCII)).isEqualTo("WEBP");
        });
        assertThat(ImmutableImage.loader().fromBytes(variants.get(0)).width).isEqualTo(320);
        assertThat(ImmutableImage.loader().fromBytes(variants.get(0)).height).isEqualTo(160);
        assertThat(ImmutableImage.loader().fromBytes(variants.get(2)).width).isEqualTo(900);
        assertThat(count("audit_logs")).isEqualTo(1);
    }

    @Test
    void acceptsJpegAndWebp() throws Exception {
        upload(image(40, 40, "jpg")).andExpect(status().isCreated());
        byte[] webp = ImmutableImage.create(40, 40).bytes(WebpWriter.DEFAULT);
        upload(webp).andExpect(status().isCreated());
    }

    @Test
    void rejectsOtherTypesWhateverTheyClaimToBe() throws Exception {
        upload("<svg xmlns='http://www.w3.org/2000/svg'/>".getBytes(StandardCharsets.UTF_8))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.success").value(false));
        upload(image(40, 40, "gif")).andExpect(status().isUnsupportedMediaType());
        assertThat(mediaStorage.files()).isEmpty();
    }

    @Test
    void rejectsEmptyAndDamagedFiles() throws Exception {
        upload(new byte[0]).andExpect(status().isBadRequest());
        byte[] whole = image(400, 400, "png");
        upload(Arrays.copyOf(whole, 40)).andExpect(status().isBadRequest());
        assertThat(mediaStorage.files()).isEmpty();
    }

    @Test
    void rejectsOversizedFiles() throws Exception {
        upload(Arrays.copyOf(image(40, 40, "png"), 8 * 1024 * 1024 + 1)).andExpect(status().is(413));
        upload(image(6000, 4001, "png")).andExpect(status().is(413));
        assertThat(mediaStorage.files()).isEmpty();
    }

    private ResultActions upload(byte[] content) throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "photo.png", "image/png", content);
        return mvc.perform(as(Role.STAFF, multipart("/admin/media/images").file(file)));
    }

    private static byte[] image(int width, int height, String format) throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), format, output);
        return output.toByteArray();
    }
}
