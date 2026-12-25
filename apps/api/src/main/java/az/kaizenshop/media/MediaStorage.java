package az.kaizenshop.media;

public interface MediaStorage {

    void requireAvailable();

    String put(String key, byte[] content, String contentType);
}
