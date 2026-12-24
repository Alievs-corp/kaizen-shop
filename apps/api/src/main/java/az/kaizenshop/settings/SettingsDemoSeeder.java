package az.kaizenshop.settings;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(12)
@Profile("local & !production")
public class SettingsDemoSeeder implements ApplicationRunner {

    private final StoreSettingsRepository settings;

    public SettingsDemoSeeder(StoreSettingsRepository settings) {
        this.settings = settings;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (settings.count() > 0) {
            return;
        }
        StoreSettings demo = new StoreSettings();
        demo.setInstagramUrl("https://www.instagram.com");
        demo.setTiktokUrl("https://www.tiktok.com");
        demo.setYoutubeUrl("https://www.youtube.com");
        settings.save(demo);
    }
}
