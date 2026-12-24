package az.kaizenshop.settings;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SettingsService {

    private final StoreSettingsRepository settings;

    public SettingsService(StoreSettingsRepository settings) {
        this.settings = settings;
    }

    @Transactional(readOnly = true)
    public SettingsResponse current() {
        return SettingsResponse.from(settings.findFirstByOrderByCreatedAtAsc().orElseGet(StoreSettings::new));
    }
}
