package az.kaizenshop.activity;

import az.kaizenshop.catalog.Accents;
import az.kaizenshop.common.BaseEntity;
import az.kaizenshop.common.LocalizedText;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "quests")
public class Quest extends BaseEntity {

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "title_az", nullable = false, length = 160))
    @AttributeOverride(name = "ru", column = @Column(name = "title_ru", nullable = false, length = 160))
    @AttributeOverride(name = "en", column = @Column(name = "title_en", nullable = false, length = 160))
    private LocalizedText title = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "description_az", nullable = false, length = 5000))
    @AttributeOverride(name = "ru", column = @Column(name = "description_ru", nullable = false, length = 5000))
    @AttributeOverride(name = "en", column = @Column(name = "description_en", nullable = false, length = 5000))
    private LocalizedText description = LocalizedText.empty();

    @Column(nullable = false, length = 20)
    private String accent = Accents.DEFAULT;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal reward;

    @Column(name = "opens_at", nullable = false)
    private Instant opensAt;

    @Column(name = "closes_at", nullable = false)
    private Instant closesAt;

    @Column(name = "max_winners")
    private Integer maxWinners;

    @Column(name = "approved_count", nullable = false)
    private int approvedCount;

    @Column(nullable = false)
    private int revision;

    @Column(nullable = false)
    private boolean active;

    public boolean full() {
        return maxWinners != null && approvedCount >= maxWinners;
    }

    public QuestPhase phaseAt(Instant now) {
        if (now.isBefore(opensAt)) {
            return QuestPhase.UPCOMING;
        }
        if (!now.isBefore(closesAt)) {
            return QuestPhase.CLOSED;
        }
        return full() ? QuestPhase.FULL : QuestPhase.OPEN;
    }
}
