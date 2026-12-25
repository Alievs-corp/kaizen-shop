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
@Table(name = "giveaways")
public class Giveaway extends BaseEntity {

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private GiveawayKind kind = GiveawayKind.GIVEAWAY;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "title_az", nullable = false, length = 160))
    @AttributeOverride(name = "ru", column = @Column(name = "title_ru", nullable = false, length = 160))
    @AttributeOverride(name = "en", column = @Column(name = "title_en", nullable = false, length = 160))
    private LocalizedText title = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "prize_az", nullable = false, length = 255))
    @AttributeOverride(name = "ru", column = @Column(name = "prize_ru", nullable = false, length = 255))
    @AttributeOverride(name = "en", column = @Column(name = "prize_en", nullable = false, length = 255))
    private LocalizedText prize = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "rules_az", nullable = false, length = 5000))
    @AttributeOverride(name = "ru", column = @Column(name = "rules_ru", nullable = false, length = 5000))
    @AttributeOverride(name = "en", column = @Column(name = "rules_en", nullable = false, length = 5000))
    private LocalizedText rules = LocalizedText.empty();

    @Column(nullable = false, length = 20)
    private String accent = Accents.DEFAULT;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "opens_at", nullable = false)
    private Instant opensAt;

    @Column(name = "closes_at", nullable = false)
    private Instant closesAt;

    @Column(name = "winner_count", nullable = false)
    private int winnerCount;

    @Column(name = "entry_count", nullable = false)
    private int entryCount;

    @Column(name = "drawn_at")
    private Instant drawnAt;

    @Column(nullable = false)
    private boolean active;

    public GiveawayPhase phaseAt(Instant now) {
        if (drawnAt != null) {
            return GiveawayPhase.DRAWN;
        }
        if (now.isBefore(opensAt)) {
            return GiveawayPhase.UPCOMING;
        }
        return now.isBefore(closesAt) ? GiveawayPhase.OPEN : GiveawayPhase.CLOSED;
    }
}
