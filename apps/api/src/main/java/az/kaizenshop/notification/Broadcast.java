package az.kaizenshop.notification;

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
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "broadcasts")
public class Broadcast extends BaseEntity {

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BroadcastKind kind = BroadcastKind.NEWS;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BroadcastChannel channel = BroadcastChannel.IN_APP;

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "title_az", nullable = false, length = 120))
    @AttributeOverride(name = "ru", column = @Column(name = "title_ru", nullable = false, length = 120))
    @AttributeOverride(name = "en", column = @Column(name = "title_en", nullable = false, length = 120))
    private LocalizedText title = LocalizedText.empty();

    @Embedded
    @AttributeOverride(name = "az", column = @Column(name = "text_az", nullable = false, length = 1000))
    @AttributeOverride(name = "ru", column = @Column(name = "text_ru", nullable = false, length = 1000))
    @AttributeOverride(name = "en", column = @Column(name = "text_en", nullable = false, length = 1000))
    private LocalizedText text = LocalizedText.empty();

    @Column(name = "product_id")
    private UUID productId;

    @Column(name = "announced_product_id", unique = true)
    private UUID announcedProductId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BroadcastStatus status = BroadcastStatus.DRAFT;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    public ConsentTopic topic() {
        if (channel == BroadcastChannel.SMS) {
            return ConsentTopic.SMS;
        }
        return kind == BroadcastKind.NEW_PRODUCT ? ConsentTopic.NEW_PRODUCTS : ConsentTopic.STORE_NEWS;
    }
}
