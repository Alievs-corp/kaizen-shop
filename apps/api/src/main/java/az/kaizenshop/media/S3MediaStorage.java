package az.kaizenshop.media;

import az.kaizenshop.common.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;

public class S3MediaStorage implements MediaStorage {

    private static final Logger log = LoggerFactory.getLogger(S3MediaStorage.class);
    private static final String CACHE_FOREVER = "public, max-age=31536000, immutable";

    private final S3Client client;
    private final String bucket;
    private final String publicUrl;

    public S3MediaStorage(S3Client client, String bucket, String publicUrl) {
        this.client = client;
        this.bucket = bucket;
        this.publicUrl = publicUrl.replaceAll("/+$", "");
    }

    @Override
    public void requireAvailable() {
    }

    @Override
    public String put(String key, byte[] content, String contentType) {
        try {
            client.putObject(
                    request -> request.bucket(bucket)
                            .key(key)
                            .contentType(contentType)
                            .cacheControl(CACHE_FOREVER),
                    RequestBody.fromBytes(content));
        } catch (SdkException e) {
            log.error("Image storage rejected {}", key, e);
            throw ApiException.unavailable("Image storage is unavailable");
        }
        return publicUrl + "/" + key;
    }
}
