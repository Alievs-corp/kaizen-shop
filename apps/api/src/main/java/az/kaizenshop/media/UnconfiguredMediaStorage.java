package az.kaizenshop.media;

import az.kaizenshop.common.ApiException;

public class UnconfiguredMediaStorage implements MediaStorage {

    @Override
    public void requireAvailable() {
        throw ApiException.unavailable("Image storage is not configured");
    }

    @Override
    public String put(String key, byte[] content, String contentType) {
        throw ApiException.unavailable("Image storage is not configured");
    }
}
