package az.kaizenshop.catalog;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, UUID> {

    @EntityGraph(attributePaths = "product")
    List<ProductVariant> findByIdInAndActiveTrueAndProductStatus(Collection<UUID> ids, ProductStatus status);
}
