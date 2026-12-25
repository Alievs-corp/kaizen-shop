package az.kaizenshop.common;

public final class PlainText {

    private static final String INVISIBLE =
            "[\\p{Cc}&&[^\\n\\t]]|[\\u200B\\u200E\\u200F\\u202A-\\u202E\\u2060\\u2066-\\u2069\\uFEFF]";

    private PlainText() {
    }

    public static String clean(String text) {
        return text.replace("\r\n", "\n").replaceAll(INVISIBLE, "").strip();
    }

    public static String preview(String text, int limit) {
        String line = text.replaceAll("\\s+", " ").strip();
        if (line.length() <= limit) {
            return line;
        }
        int end = Character.isHighSurrogate(line.charAt(limit - 1)) ? limit - 1 : limit;
        return line.substring(0, end);
    }
}
