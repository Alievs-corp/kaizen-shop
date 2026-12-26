package az.kaizenshop.promotion;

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
@Table(name = "referrals")
public class Referral extends BaseEntity {

    @Column(name = "referrer_id", nullable = false, updatable = false)
    private UUID referrerId;

    @Column(name = "referee_id", nullable = false, updatable = false, unique = true)
    private UUID refereeId;

    @Column(nullable = false, updatable = false, unique = true, length = 73)
    private String pair;

    @Column(name = "rewarded_order_id")
    private UUID rewardedOrderId;

    @Column(name = "rewarded_at")
    private Instant rewardedAt;

    @Column(name = "reversed_at")
    private Instant reversedAt;

    public static String pairOf(UUID first, UUID second) {
        String one = first.toString();
        String other = second.toString();
        return one.compareTo(other) < 0 ? one + ":" + other : other + ":" + one;
    }
}
