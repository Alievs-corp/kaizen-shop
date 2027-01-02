package az.kaizenshop.auth;

import az.kaizenshop.common.ApiException;
import java.util.Locale;
import java.util.regex.Pattern;

public final class EmailAddresses {

    private static final int MAX_LENGTH = 254;
    private static final Pattern ADDRESS = Pattern.compile("[^\\s@<>\"]+@[^\\s@<>\".]+(\\.[^\\s@<>\".]+)+");

    private EmailAddresses() {
    }

    public static String normalize(String raw) {
        String email = raw == null ? "" : raw.trim().toLowerCase(Locale.ROOT);
        if (email.length() > MAX_LENGTH || !ADDRESS.matcher(email).matches()) {
            throw ApiException.invalid("email", "Enter a valid email address");
        }
        return email;
    }
}
