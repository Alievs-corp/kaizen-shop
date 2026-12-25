package az.kaizenshop.wishlist;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "product_requests")
public class ProductRequest extends BaseEntity {

    @Column(name = "author_id", nullable = false, updatable = false)
    private UUID authorId;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(name = "name_key", nullable = false, unique = true, length = 160)
    private String nameKey;

    @Column(length = 500)
    private String link;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductRequestStatus status = ProductRequestStatus.PENDING;

    @Column(name = "product_id")
    private UUID productId;

    @Column(name = "vote_count", nullable = false)
    private int voteCount;
}
