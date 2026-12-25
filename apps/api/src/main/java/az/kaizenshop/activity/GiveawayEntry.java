package az.kaizenshop.activity;

import az.kaizenshop.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "giveaway_entries")
public class GiveawayEntry extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "giveaway_id", nullable = false, updatable = false)
    private Giveaway giveaway;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, updatable = false, length = 1000)
    private String answer = "";

    @Column(nullable = false)
    private boolean won;

    public EntryResult result() {
        if (giveaway.getDrawnAt() == null) {
            return EntryResult.PENDING;
        }
        return won ? EntryResult.WON : EntryResult.LOST;
    }
}
