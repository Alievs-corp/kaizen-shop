package az.kaizenshop.seller;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

interface SellerEntryRepository extends Repository<SellerEntry, UUID> {

    record PaidOut(UUID sellerId, BigDecimal amount) {
    }

    SellerEntry saveAndFlush(SellerEntry entry);

    Optional<SellerEntry> findByKey(String key);

    Optional<SellerEntry> findByIdAndSellerIdAndKind(UUID id, UUID sellerId, SellerEntryKind kind);

    Page<SellerEntry> findAll(Specification<SellerEntry> matching, Pageable pageable);

    @Query("select e.reference from SellerEntry e where e.kind = PAYOUT_CANCELLED and e.reference in :ids")
    Set<UUID> findCancelled(@Param("ids") Collection<UUID> ids);

    @Query("select new az.kaizenshop.seller.SellerEntryRepository$PaidOut(e.sellerId, sum(-e.amount)) "
            + "from SellerEntry e where e.sellerId in :ids and e.kind in (PAYOUT, PAYOUT_CANCELLED) group by e.sellerId")
    List<PaidOut> sumPaidOut(@Param("ids") Collection<UUID> ids);
}
