package az.kaizenshop.activity;

import az.kaizenshop.catalog.Accents;
import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "activity_events")
public class ActivityEvent extends BaseEntity {

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EventKind kind = EventKind.MEETUP;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "title_az", nullable = false, length = 160))
    @AttributeOverride(name = "ru", column = @Column(name = "title_ru", nullable = false, length = 160))
    @AttributeOverride(name = "en", column = @Column(name = "title_en", nullable = false, length = 160))
    private LocalizedText title = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "summary_az", nullable = false, length = 300))
    @AttributeOverride(name = "ru", column = @Column(name = "summary_ru", nullable = false, length = 300))
    @AttributeOverride(name = "en", column = @Column(name = "summary_en", nullable = false, length = 300))
    private LocalizedText summary = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "description_az", nullable = false, length = 5000))
    @AttributeOverride(name = "ru", column = @Column(name = "description_ru", nullable = false, length = 5000))
    @AttributeOverride(name = "en", column = @Column(name = "description_en", nullable = false, length = 5000))
    private LocalizedText description = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "place_az", nullable = false, length = 255))
    @AttributeOverride(name = "ru", column = @Column(name = "place_ru", nullable = false, length = 255))
    @AttributeOverride(name = "en", column = @Column(name = "place_en", nullable = false, length = 255))
    private LocalizedText place = LocalizedText.empty();

    @Column(nullable = false, length = 20)
    private String accent = Accents.DEFAULT;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @Column(name = "registration_closes_at", nullable = false)
    private Instant registrationClosesAt;

    @Column
    private Integer capacity;

    @Column(name = "registered_count", nullable = false)
    private int registeredCount;

    @Column(nullable = false)
    private boolean active;

    @Column(nullable = false)
    private boolean cancelled;

    public Integer remaining() {
        return capacity == null ? null : Math.max(0, capacity - registeredCount);
    }

    public RegistrationState registrationAt(Instant now) {
        if (cancelled) {
            return RegistrationState.CANCELLED;
        }
        if (!now.isBefore(registrationClosesAt)) {
            return RegistrationState.CLOSED;
        }
        return capacity != null && registeredCount >= capacity ? RegistrationState.FULL : RegistrationState.OPEN;
    }
}
