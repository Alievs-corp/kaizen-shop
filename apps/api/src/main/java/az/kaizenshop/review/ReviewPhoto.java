package az.kaizenshop.review;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "review_photos")
public class ReviewPhoto extends BaseEntity {

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "review_id")
    private UUID reviewId;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false, updatable = false, length = 500)
    private String url;
}
