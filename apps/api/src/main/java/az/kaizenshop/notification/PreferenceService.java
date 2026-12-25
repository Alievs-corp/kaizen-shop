package az.kaizenshop.notification;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.notification.PreferenceDtos.PreferencesRequest;
import az.kaizenshop.notification.PreferenceDtos.PreferencesResponse;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PreferenceService {

    private final NotificationPreferenceRepository preferences;
    private final Clock clock;

    public PreferenceService(NotificationPreferenceRepository preferences, Clock clock) {
        this.preferences = preferences;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PreferencesResponse get(UUID userId) {
        return preferences.findByUserId(userId).map(PreferencesResponse::from).orElseGet(PreferencesResponse::none);
    }

    @Transactional
    public PreferencesResponse update(UUID userId, PreferencesRequest request) {
        Instant now = Instant.now(clock);
        preferences.insertIfAbsent(UUID.randomUUID(), userId, now);
        NotificationPreference preference = preferences.lockByUserId(userId)
                .orElseThrow(() -> ApiException.conflict("Conflicting update"));
        preference.setSmsConsentAt(consent(preference.getSmsConsentAt(), request.sms(), now));
        preference.setInAppConsentAt(consent(preference.getInAppConsentAt(), request.inApp(), now));
        preference.setNewProductsConsentAt(consent(preference.getNewProductsConsentAt(), request.newProducts(), now));
        return PreferencesResponse.from(preference);
    }

    private static Instant consent(Instant given, boolean wanted, Instant now) {
        if (!wanted) {
            return null;
        }
        return given == null ? now : given;
    }
}
