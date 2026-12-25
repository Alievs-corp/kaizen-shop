package az.kaizenshop.activity;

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
@Table(name = "giveaway_draws")
public class GiveawayDraw extends BaseEntity {

    @Column(name = "giveaway_id", nullable = false, updatable = false, unique = true)
    private UUID giveawayId;

    @Column(name = "actor_id", nullable = false, updatable = false)
    private UUID actorId;

    @Column(updatable = false, length = 64)
    private String seed;

    @Column(name = "entry_count", nullable = false, updatable = false)
    private int entryCount;

    @Column(name = "entries_digest", nullable = false, updatable = false, length = 64)
    private String entriesDigest;
}
