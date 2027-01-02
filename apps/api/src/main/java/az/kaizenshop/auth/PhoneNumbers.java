package az.kaizenshop.auth;

import az.kaizenshop.common.ApiException;
import java.util.regex.Pattern;

public final class PhoneNumbers {

    private static final Pattern SEPARATORS = Pattern.compile("[\\s\\-()]");
    private static final Pattern E164 = Pattern.compile("^\\+[1-9]\\d{7,14}$");

    private PhoneNumbers() {
    }

    public static String normalize(String field, String raw) {
        try {
            return normalize(raw);
        } catch (ApiException e) {
            throw ApiException.invalid(field, e.getMessage());
        }
    }

    public static String normalize(String raw) {
        if (raw == null) {
            throw ApiException.badRequest("Phone number is required");
        }
        String cleaned = SEPARATORS.matcher(raw).replaceAll("");
        if (!E164.matcher(cleaned).matches()) {
            throw ApiException.badRequest("Phone number must be in international format");
        }
        return cleaned;
    }
}
