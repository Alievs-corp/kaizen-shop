package az.kaizenshop.settings;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "store_settings")
public class StoreSettings extends BaseEntity {

    @Column(nullable = false, length = 20)
    private String phone = "";

    @Column(nullable = false, length = 255)
    private String email = "";

    @Column(nullable = false, length = 255)
    private String address = "";

    @Column(name = "instagram_url", nullable = false, length = 500)
    private String instagramUrl = "";

    @Column(name = "tiktok_url", nullable = false, length = 500)
    private String tiktokUrl = "";

    @Column(name = "youtube_url", nullable = false, length = 500)
    private String youtubeUrl = "";

    @Column(name = "telegram_url", nullable = false, length = 500)
    private String telegramUrl = "";

    @Column(name = "whatsapp_url", nullable = false, length = 500)
    private String whatsappUrl = "";
}
