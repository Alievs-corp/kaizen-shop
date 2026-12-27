package az.kaizenshop.catalog;

import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, UUID>, JpaSpecificationExecutor<Product> {

    @Override
    @EntityGraph(attributePaths = {"category", "franchise"})
    Page<Product> findAll(Specification<Product> specification, Pageable pageable);

    @EntityGraph(attributePaths = {"category", "franchise"})
    Optional<Product> findBySlugAndStatus(String slug, ProductStatus status);

    @Query("select p.id from Product p where p.id in :ids and p.status = :status")
    List<UUID> findIds(@Param("ids") Collection<UUID> ids, @Param("status") ProductStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id = :id")
    Optional<Product> lockById(@Param("id") UUID id);

    @Modifying
    @Query("update Product p set p.rating = :rating, p.ratingCount = :ratingCount where p.id = :id")
    void updateRating(
            @Param("id") UUID id, @Param("rating") BigDecimal rating, @Param("ratingCount") int ratingCount);

    boolean existsByCategoryId(UUID categoryId);

    boolean existsByFranchiseId(UUID franchiseId);

    Optional<Product> findBySlug(String slug);

    boolean existsByIdAndSellerId(UUID id, UUID sellerId);

    Optional<Product> findByIdAndSellerId(UUID id, UUID sellerId);

    long countByStatus(ProductStatus status);

    @Query("select new az.kaizenshop.catalog.IdCount(p.category.id, count(p)) from Product p group by p.category.id")
    List<IdCount> countByCategory();

    @Query("select new az.kaizenshop.catalog.IdCount(p.category.id, count(p)) from Product p "
            + "where p.status = :status group by p.category.id")
    List<IdCount> countByCategory(@Param("status") ProductStatus status);

    @Query("select new az.kaizenshop.catalog.IdCount(p.franchise.id, count(p)) from Product p "
            + "where p.franchise is not null group by p.franchise.id")
    List<IdCount> countByFranchise();

    @Query("select new az.kaizenshop.catalog.IdCount(p.franchise.id, count(p)) from Product p "
            + "where p.status = :status and p.franchise is not null group by p.franchise.id")
    List<IdCount> countByFranchise(@Param("status") ProductStatus status);

    @Query("select count(p) from Product p where p.status = :status and "
            + "(select coalesce(sum(v.stock), 0) from ProductVariant v where v.product = p and v.active = true) "
            + "between :minimum and :maximum")
    long countByStockBetween(
            @Param("status") ProductStatus status, @Param("minimum") long minimum, @Param("maximum") long maximum);

    @Query("select p from Product p where p.status = :status and p.id <> :id "
            + "and (p.category.id = :categoryId or p.franchise.id = :franchiseId) "
            + "order by case when p.franchise.id = :franchiseId and p.category.id = :categoryId then 0 "
            + "when p.franchise.id = :franchiseId then 1 else 2 end, p.popularity desc, p.createdAt desc, p.id")
    List<Product> findSimilar(
            @Param("id") UUID id,
            @Param("categoryId") UUID categoryId,
            @Param("franchiseId") UUID franchiseId,
            @Param("status") ProductStatus status,
            Pageable pageable);
}
