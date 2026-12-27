package az.kaizenshop.order;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<Order, UUID>, JpaSpecificationExecutor<Order> {

    @Query(value = "select nextval('order_number_seq')", nativeQuery = true)
    long nextNumber();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id")
    Optional<Order> lockById(@Param("id") UUID id);

    Optional<Order> findByUserIdAndRequestId(UUID userId, UUID requestId);

    Optional<Order> findByIdAndUserId(UUID id, UUID userId);

    Page<Order> findByUserId(UUID userId, Pageable page);

    long countByUserIdAndStatus(UUID userId, OrderStatus status);

    @Query("select o.id from Order o where o.status = PENDING_PAYMENT and o.reservedUntil <= :now order by o.reservedUntil")
    List<UUID> findOverdue(@Param("now") Instant now, Pageable limit);

    @Query("select l from OrderLine l where l.order.id in :ids order by l.position")
    List<OrderLine> findLines(@Param("ids") Collection<UUID> ids);

    @Query("select l from OrderLine l where l.order.id in :ids and l.sellerId = :sellerId order by l.position")
    List<OrderLine> findLinesSoldBy(@Param("sellerId") UUID sellerId, @Param("ids") Collection<UUID> ids);

    @Query("select count(l) > 0 from OrderLine l where l.order.userId = :userId and l.productId = :productId "
            + "and l.order.status in :statuses")
    boolean hasBought(
            @Param("userId") UUID userId,
            @Param("productId") UUID productId,
            @Param("statuses") Collection<OrderStatus> statuses);

    @Query("select o from Order o where o.paidAt >= :from and o.paidAt < :to order by o.paidAt, o.id")
    List<Order> findPaid(@Param("from") Instant from, @Param("to") Instant to);

    @Query("select new az.kaizenshop.order.OrderReports$ProductSale(l.productId, max(l.productName.az), "
            + "count(distinct l.order.id), sum(l.quantity), "
            + "sum(l.lineTotal - l.campaignDiscount - l.promoDiscount)) "
            + "from OrderLine l where l.order.paidAt >= :from and l.order.paidAt < :to group by l.productId")
    List<OrderReports.ProductSale> sumByProduct(@Param("from") Instant from, @Param("to") Instant to);

    @Query("select new az.kaizenshop.order.OrderReports$CampaignSale(l.campaignId, "
            + "count(distinct l.order.id), sum(l.quantity), "
            + "sum(l.lineTotal - l.campaignDiscount - l.promoDiscount), sum(l.campaignDiscount)) "
            + "from OrderLine l where l.order.paidAt >= :from and l.order.paidAt < :to "
            + "and l.campaignId is not null group by l.campaignId")
    List<OrderReports.CampaignSale> sumByCampaign(@Param("from") Instant from, @Param("to") Instant to);

    @Query("select distinct o.userId from Order o where o.paidAt < :from and o.userId in :userIds")
    Set<UUID> findBuyersBefore(@Param("from") Instant from, @Param("userIds") Collection<UUID> userIds);

    boolean existsByUserIdAndStatusIn(UUID userId, Collection<OrderStatus> statuses);
}
