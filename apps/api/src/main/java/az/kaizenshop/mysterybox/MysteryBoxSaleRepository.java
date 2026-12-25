package az.kaizenshop.mysterybox;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MysteryBoxSaleRepository extends JpaRepository<MysteryBoxSale, UUID> {

    Optional<MysteryBoxSale> findByReference(UUID reference);

    @Query("select s.boxId from MysteryBoxSale s where s.reference = :reference")
    Optional<UUID> findBoxId(@Param("reference") UUID reference);

    boolean existsByBoxId(UUID boxId);

    Page<MysteryBoxSale> findByUserIdAndStatusNot(UUID userId, MysteryBoxSaleStatus status, Pageable pageable);
}
