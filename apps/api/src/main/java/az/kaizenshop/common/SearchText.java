package az.kaizenshop.common;

import java.util.Locale;

public final class SearchText {

    private static final String ACCENTED = "\u0131\u0259\u00f6\u00fc\u015f\u00e7\u011f";
    private static final String PLAIN = "ieouscg";

    private SearchText() {
    }

    public static String fold(String text) {
        String folded = text.replace('\u0130', 'i').toLowerCase(Locale.ROOT);
        for (int i = 0; i < ACCENTED.length(); i++) {
            folded = folded.replace(ACCENTED.charAt(i), PLAIN.charAt(i));
        }
        return folded.replaceAll("[^\\p{L}\\p{N}]+", " ").strip();
    }

    public static String contains(String text) {
        return "%" + fold(text) + "%";
    }
}
