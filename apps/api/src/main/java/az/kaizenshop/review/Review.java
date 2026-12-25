package az.kaizenshop.review;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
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
@Table(name = "reviews")
public class Review extends BaseEntity {

    private static final String STORE = "store";

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "product_id", updatable = false)
    private UUID productId;

    @Column(name = "target_key", nullable = false, updatable = false, length = 36)
    private String targetKey;

    @Column(nullable = false)
    private int rating;

    @Column(nullable = false, length = 2000)
    private String text;

    @Column(name = "verified_purchase", nullable = false)
    private boolean verifiedPurchase;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReviewStatus status = ReviewStatus.PENDING;

    @Column(nullable = false)
    private int revision = 1;

    @Column(name = "reply_text", length = 2000)
    private String replyText;

    @Column(name = "replied_at")
    private Instant repliedAt;

    static String targetKey(UUID productId) {
        return productId == null ? STORE : productId.toString();
    }
}
