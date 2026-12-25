package az.kaizenshop.settings;

import az.kaizenshop.audit.AuditService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SettingsService {

    private final StoreSettingsRepository settings;
    private final AuditService audit;

    public SettingsService(StoreSettingsRepository settings, AuditService audit) {
        this.settings = settings;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public SettingsResponse current() {
        return SettingsResponse.from(stored());
    }

    @Transactional
    public SettingsResponse update(AdminSettingsRequest request) {
        StoreSettings current = stored();
        SettingsResponse before = SettingsResponse.from(current);
        current.setPhone(clean(request.phone()));
        current.setEmail(clean(request.email()));
        current.setAddress(clean(request.address()));
        current.setInstagramUrl(clean(request.instagramUrl()));
        current.setTiktokUrl(clean(request.tiktokUrl()));
        current.setYoutubeUrl(clean(request.youtubeUrl()));
        current.setTelegramUrl(clean(request.telegramUrl()));
        current.setWhatsappUrl(clean(request.whatsappUrl()));
        SettingsResponse after = SettingsResponse.from(settings.saveAndFlush(current));
        audit.record("SETTINGS_UPDATE", "StoreSettings", current.getId(), before, after);
        return after;
    }

    private StoreSettings stored() {
        return settings.findFirstByOrderByCreatedAtAsc().orElseGet(StoreSettings::new);
    }

    private static String clean(String value) {
        return value == null ? "" : value.trim();
    }
}
