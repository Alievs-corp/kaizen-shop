package az.kaizenshop.catalog.admin;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.catalog.Franchise;
import az.kaizenshop.catalog.FranchiseRepository;
import az.kaizenshop.catalog.IdCount;
import az.kaizenshop.catalog.ProductRepository;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Slugs;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminFranchiseService {

    private static final String ENTITY = "Franchise";

    private final FranchiseRepository franchises;
    private final ProductRepository products;
    private final AuditService audit;

    public AdminFranchiseService(FranchiseRepository franchises, ProductRepository products, AuditService audit) {
        this.franchises = franchises;
        this.products = products;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminFranchise> list() {
        Map<UUID, Long> counts = IdCount.toMap(products.countByFranchise());
        return franchises.findAllByOrderBySortOrderAscSlugAsc().stream()
                .map(franchise -> AdminFranchise.from(franchise, counts.getOrDefault(franchise.getId(), 0L)))
                .toList();
    }

    @Transactional
    public AdminFranchise create(AdminFranchiseRequest request) {
        Franchise franchise = new Franchise();
        franchise.setSlug(slugFor(request, franchise.getId()));
        apply(franchise, request);
        AdminFranchise after = AdminFranchise.from(franchises.saveAndFlush(franchise), 0);
        audit.record("FRANCHISE_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminFranchise update(UUID id, AdminFranchiseRequest request) {
        Franchise franchise = find(id);
        AdminFranchise before = view(franchise);
        franchise.setSlug(slugFor(request, id));
        apply(franchise, request);
        franchises.flush();
        AdminFranchise after = view(franchise);
        audit.record("FRANCHISE_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        Franchise franchise = find(id);
        if (products.existsByFranchiseId(id)) {
            throw ApiException.conflict("Anime universe has products");
        }
        AdminFranchise before = AdminFranchise.from(franchise, 0);
        franchises.delete(franchise);
        franchises.flush();
        audit.record("FRANCHISE_DELETE", ENTITY, id, before, null);
    }

    private static void apply(Franchise franchise, AdminFranchiseRequest request) {
        franchise.setName(request.name().toText());
        if (request.accent() != null) {
            franchise.setAccent(request.accent());
        }
        if (request.sortOrder() != null) {
            franchise.setSortOrder(request.sortOrder());
        }
        if (request.active() != null) {
            franchise.setActive(request.active());
        }
    }

    private String slugFor(AdminFranchiseRequest request, UUID id) {
        if (request.slug() == null || request.slug().isBlank()) {
            return Slugs.unique(request.name().az(), candidate -> taken(candidate, id));
        }
        String slug = Slugs.of(request.slug());
        if (taken(slug, id)) {
            throw ApiException.conflict("Slug already in use");
        }
        return slug;
    }

    private boolean taken(String slug, UUID id) {
        return franchises.findBySlug(slug)
                .filter(other -> !other.getId().equals(id))
                .isPresent();
    }

    private AdminFranchise view(Franchise franchise) {
        long count = IdCount.toMap(products.countByFranchise()).getOrDefault(franchise.getId(), 0L);
        return AdminFranchise.from(franchise, count);
    }

    private Franchise find(UUID id) {
        return franchises.findById(id).orElseThrow(() -> ApiException.notFound("Anime universe not found"));
    }
}
