package az.kaizenshop.media;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.config.AppProperties;
import com.sksamuel.scrimage.ImmutableImage;
import com.sksamuel.scrimage.webp.WebpWriter;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Semaphore;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class ImageRenderer {

    public static final int[] WIDTHS = {320, 640, 1280};

    private static final Logger log = LoggerFactory.getLogger(ImageRenderer.class);
    private static final Set<String> FORMATS = Set.of("jpeg", "png", "webp");
    private static final WebpWriter WRITER = WebpWriter.DEFAULT.withQ(82).withM(4);

    static {
        ImageIO.setUseCache(false);
        ImageIO.scanForPlugins();
    }

    private final long maxPixels;
    private final Semaphore turn = new Semaphore(1, true);

    public ImageRenderer(AppProperties properties) {
        this.maxPixels = properties.media().maxPixels();
    }

    public Map<Integer, byte[]> render(byte[] source) {
        requireSupported(source);
        turn.acquireUninterruptibly();
        try {
            ImmutableImage image = ImmutableImage.loader().detectOrientation(true).fromBytes(source);
            Map<Integer, byte[]> variants = new LinkedHashMap<>();
            for (int width : WIDTHS) {
                ImmutableImage scaled = image.width > width ? image.scaleToWidth(width) : image;
                variants.put(width, scaled.bytes(WRITER));
            }
            return variants;
        } catch (IOException | RuntimeException e) {
            log.warn("Image could not be processed: {}", e.toString());
            throw ApiException.badRequest("Image could not be read");
        } finally {
            turn.release();
        }
    }

    private void requireSupported(byte[] source) {
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(source))) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw unsupported();
            }
            ImageReader reader = readers.next();
            try {
                if (!FORMATS.contains(reader.getFormatName().toLowerCase(Locale.ROOT))) {
                    throw unsupported();
                }
                reader.setInput(input, true, true);
                long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
                if (pixels > maxPixels) {
                    throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "Image has too many pixels");
                }
            } finally {
                reader.dispose();
            }
        } catch (IOException e) {
            throw ApiException.badRequest("Image could not be read");
        }
    }

    private static ApiException unsupported() {
        return new ApiException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Only JPEG, PNG and WebP images are accepted");
    }
}
