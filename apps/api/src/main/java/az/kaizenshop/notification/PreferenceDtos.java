package az.kaizenshop.notification;

import jakarta.validation.constraints.NotNull;

public final class PreferenceDtos {

    private PreferenceDtos() {
    }

    public record PreferencesResponse(boolean sms, boolean inApp, boolean newProducts) {

        static PreferencesResponse none() {
            return new PreferencesResponse(false, false, false);
        }

        static PreferencesResponse from(NotificationPreference preference) {
            return new PreferencesResponse(
                    preference.allows(ConsentTopic.SMS),
                    preference.allows(ConsentTopic.STORE_NEWS),
                    preference.allows(ConsentTopic.NEW_PRODUCTS));
        }
    }

    public record PreferencesRequest(
            @NotNull Boolean sms, @NotNull Boolean inApp, @NotNull Boolean newProducts) {
    }
}
