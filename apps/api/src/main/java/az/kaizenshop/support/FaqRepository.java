package az.kaizenshop.support;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FaqRepository extends JpaRepository<FaqEntry, UUID> {

    List<FaqEntry> findByActiveTrueOrderBySortOrderAscCreatedAtAsc();

    List<FaqEntry> findAllByOrderBySortOrderAscCreatedAtAsc();
}
