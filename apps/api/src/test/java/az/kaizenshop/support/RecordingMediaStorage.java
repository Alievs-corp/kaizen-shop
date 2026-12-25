package az.kaizenshop.support;

import az.kaizenshop.media.MediaStorage;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public class RecordingMediaStorage implements MediaStorage {

    private final Map<String, byte[]> files = Collections.synchronizedMap(new LinkedHashMap<>());

    @Override
    public void requireAvailable() {
    }

    @Override
    public String put(String key, byte[] content, String contentType) {
        files.put(key, content);
        return "https://media.test/" + key;
    }

    public Map<String, byte[]> files() {
        return files;
    }

    public void clear() {
        files.clear();
    }
}
