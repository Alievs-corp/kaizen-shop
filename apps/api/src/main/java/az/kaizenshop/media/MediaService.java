package az.kaizenshop.media;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.config.AppProperties;
import java.io.IOException;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class MediaService {

    private static final String WEBP = "image/webp";

    private final MediaStorage storage;
    private final ImageRenderer renderer;
    private final AuditService audit;
    private final long maxFileSize;

    public MediaService(
            MediaStorage storage, ImageRenderer renderer, AuditService audit, AppProperties properties) {
        this.storage = storage;
        this.renderer = renderer;
        this.audit = audit;
        this.maxFileSize = properties.media().maxFileSize().toBytes();
    }

    public UploadedImage uploadImage(MultipartFile file) {
        storage.requireAvailable();
        if (file.isEmpty()) {
            throw ApiException.badRequest("Image is empty");
        }
        if (file.getSize() > maxFileSize) {
            throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "Image file is too large");
        }
        UUID id = UUID.randomUUID();
        String url = null;
        for (Map.Entry<Integer, byte[]> variant : renderer.render(read(file)).entrySet()) {
            url = storage.put("images/" + id + "/" + variant.getKey() + ".webp", variant.getValue(), WEBP);
        }
        UploadedImage uploaded = new UploadedImage(id, url);
        audit.record("IMAGE_UPLOAD", "Image", id, null, uploaded);
        return uploaded;
    }

    private static byte[] read(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw ApiException.badRequest("Image could not be read");
        }
    }
}
