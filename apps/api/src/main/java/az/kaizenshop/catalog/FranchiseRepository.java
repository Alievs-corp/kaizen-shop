package az.kaizenshop.catalog;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FranchiseRepository extends JpaRepository<Franchise, UUID> {

    Optional<Franchise> findBySlug(String slug);

    List<Franchise> findAllByOrderBySortOrderAscSlugAsc();

    List<Franchise> findByActiveTrueOrderBySortOrderAscSlugAsc();

    long countByActiveTrue();
}
