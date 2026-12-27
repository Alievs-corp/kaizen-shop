package az.kaizenshop.seller;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface SellerSaleRepository extends JpaRepository<SellerSale, UUID> {

    record Earned(UUID sellerId, BigDecimal goods, BigDecimal commission, BigDecimal ready) {
    }

    record Turnover(
            long orders,
            long items,
            BigDecimal goods,
            BigDecimal commission,
            BigDecimal returnedGoods,
            BigDecimal returnedCommission) {
    }

    record ProductTurnover(UUID productId, String name, long items, BigDecimal goods, BigDecimal returnedGoods) {
    }

    List<SellerSale> findByOrderId(UUID orderId);

    List<SellerSale> findByOrderLineIdIn(Collection<UUID> lineIds);

    @Query("select new az.kaizenshop.seller.SellerSaleRepository$Earned(s.sellerId, sum(s.goods - s.returnedGoods), "
            + "sum(s.commission - s.returnedCommission), "
            + "sum(case when s.availableAt <= :now then s.goods - s.returnedGoods - s.commission + s.returnedCommission "
            + "else 0 end)) from SellerSale s where s.sellerId in :ids group by s.sellerId")
    List<Earned> sumEarned(@Param("ids") Collection<UUID> ids, @Param("now") Instant now);

    @Query("select new az.kaizenshop.seller.SellerSaleRepository$Turnover(count(distinct s.orderId), "
            + "coalesce(sum(s.quantity), 0), coalesce(sum(s.goods), 0), coalesce(sum(s.commission), 0), "
            + "coalesce(sum(s.returnedGoods), 0), coalesce(sum(s.returnedCommission), 0)) "
            + "from SellerSale s where s.sellerId = :sellerId and s.soldAt >= :from and s.soldAt < :to")
    Turnover sumTurnover(@Param("sellerId") UUID sellerId, @Param("from") Instant from, @Param("to") Instant to);

    @Query("select new az.kaizenshop.seller.SellerSaleRepository$ProductTurnover(s.productId, max(s.productName), "
            + "sum(s.quantity), sum(s.goods), sum(s.returnedGoods)) "
            + "from SellerSale s where s.sellerId = :sellerId and s.soldAt >= :from and s.soldAt < :to "
            + "group by s.productId order by sum(s.goods) desc, s.productId")
    List<ProductTurnover> sumProducts(
            @Param("sellerId") UUID sellerId, @Param("from") Instant from, @Param("to") Instant to);
}
