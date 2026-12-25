package az.kaizenshop.notification;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "notification_preferences")
public class NotificationPreference extends BaseEntity {

    @Column(name = "user_id", nullable = false, unique = true, updatable = false)
    private UUID userId;

    @Column(name = "sms_consent_at")
    private Instant smsConsentAt;

    @Column(name = "in_app_consent_at")
    private Instant inAppConsentAt;

    @Column(name = "new_products_consent_at")
    private Instant newProductsConsentAt;

    public boolean allows(ConsentTopic topic) {
        return switch (topic) {
            case SMS -> smsConsentAt != null;
            case STORE_NEWS -> inAppConsentAt != null;
            case NEW_PRODUCTS -> newProductsConsentAt != null;
        };
    }
}
