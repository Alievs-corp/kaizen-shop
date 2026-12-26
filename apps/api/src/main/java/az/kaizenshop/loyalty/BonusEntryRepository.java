package az.kaizenshop.loyalty;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.repository.Repository;

public interface BonusEntryRepository extends Repository<BonusEntry, UUID> {

    BonusEntry saveAndFlush(BonusEntry entry);

    Optional<BonusEntry> findByKey(String key);

    boolean existsByKey(String key);

    boolean existsByUserIdAndKind(UUID userId, BonusKind kind);

    boolean existsByUserIdAndKindAndPurchaseAmountGreaterThan(UUID userId, BonusKind kind, BigDecimal amount);

    List<BonusEntry> findByReferenceAndKind(UUID reference, BonusKind kind);

    Page<BonusEntry> findByUserId(UUID userId, Pageable pageable);
}
