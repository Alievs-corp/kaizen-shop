package az.kaizenshop.mysterybox;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MysteryBoxRepository extends JpaRepository<MysteryBox, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from MysteryBox b where b.id = :id")
    Optional<MysteryBox> lockById(@Param("id") UUID id);

    Optional<MysteryBox> findBySlug(String slug);

    List<MysteryBox> findAllByOrderBySortOrderAscSlugAsc();

    List<MysteryBox> findByActiveTrueOrderBySortOrderAscSlugAsc();
}
