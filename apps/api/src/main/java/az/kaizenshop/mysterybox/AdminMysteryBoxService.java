package az.kaizenshop.mysterybox;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.catalog.CatalogDtos.VariantRef;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.Slugs;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminMysteryBoxService {

    private static final String ENTITY = "MysteryBox";

    private final MysteryBoxRepository boxes;
    private final MysteryBoxSaleRepository sales;
    private final CatalogService catalog;
    private final AuditService audit;

    public AdminMysteryBoxService(
            MysteryBoxRepository boxes, MysteryBoxSaleRepository sales, CatalogService catalog, AuditService audit) {
        this.boxes = boxes;
        this.sales = sales;
        this.catalog = catalog;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminMysteryBox> list() {
        List<MysteryBox> found = boxes.findAllByOrderBySortOrderAscSlugAsc();
        Map<UUID, VariantRef> variants = catalog.variantRefs(
                found.stream().flatMap(box -> box.variantIds().stream()).collect(Collectors.toSet()));
        return found.stream().map(box -> AdminMysteryBox.from(box, variants)).toList();
    }

    @Transactional
    public AdminMysteryBox create(AdminMysteryBoxRequest request) {
        MysteryBox box = new MysteryBox();
        apply(box, request);
        AdminMysteryBox after = view(boxes.saveAndFlush(box));
        audit.record("MYSTERY_BOX_CREATE", ENTITY, box.getId(), null, after);
        return after;
    }

    @Transactional
    public AdminMysteryBox update(UUID id, AdminMysteryBoxRequest request) {
        MysteryBox box = lock(id);
        AdminMysteryBox before = view(box);
        apply(box, request);
        boxes.flush();
        AdminMysteryBox after = view(box);
        audit.record("MYSTERY_BOX_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        MysteryBox box = lock(id);
        if (sales.existsByBoxId(id)) {
            throw ApiException.conflict("Mystery box has sales");
        }
        AdminMysteryBox before = view(box);
        boxes.delete(box);
        boxes.flush();
        audit.record("MYSTERY_BOX_DELETE", ENTITY, id, before, null);
    }

    private void apply(MysteryBox box, AdminMysteryBoxRequest request) {
        if (request.franchiseId() != null && !catalog.franchiseExists(request.franchiseId())) {
            throw ApiException.invalid("franchiseId", "Anime universe not found");
        }
        if (request.seriesLimit() != null && request.seriesLimit() < box.getSoldCount()) {
            throw ApiException.invalid("seriesLimit", "Must not be below the number sold");
        }
        Set<PoolItem> pool = pool(request);
        box.setSlug(slugFor(request, box.getId()));
        box.setName(LocalizedText.of(request.name().az(), request.name().ru(), request.name().en()));
        box.setDescription(request.description() == null
                ? LocalizedText.empty()
                : LocalizedText.of(
                        request.description().az(), request.description().ru(), request.description().en()));
        box.setFranchiseId(request.franchiseId());
        box.setAccent(request.accent());
        box.setImageUrl(request.imageUrl());
        box.setPrice(Money.of(request.price()));
        box.setApproximateValue(Money.of(request.approximateValue()));
        box.setItemCount(request.itemCount());
        box.setSeriesLimit(request.seriesLimit());
        box.setSortOrder(request.sortOrder());
        box.setActive(request.active());
        box.getPool().retainAll(pool);
        box.getPool().addAll(pool);
    }

    private Set<PoolItem> pool(AdminMysteryBoxRequest request) {
        Set<UUID> variantIds =
                request.pool().stream().map(AdminMysteryBoxRequest.Item::variantId).collect(Collectors.toSet());
        if (variantIds.size() != request.pool().size()) {
            throw ApiException.invalid("pool", "The same item is listed twice");
        }
        if (catalog.variantRefs(variantIds).size() != variantIds.size()) {
            throw ApiException.invalid("pool", "Item not found");
        }
        if (request.active() && variantIds.size() < request.itemCount()) {
            throw ApiException.invalid("pool", "The pool is smaller than the item count");
        }
        return request.pool().stream()
                .map(item -> new PoolItem(item.variantId(), item.weight()))
                .collect(Collectors.toSet());
    }

    private String slugFor(AdminMysteryBoxRequest request, UUID id) {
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
        return boxes.findBySlug(slug).filter(other -> !other.getId().equals(id)).isPresent();
    }

    private MysteryBox lock(UUID id) {
        return boxes.lockById(id).orElseThrow(() -> ApiException.notFound("Mystery box not found"));
    }

    private AdminMysteryBox view(MysteryBox box) {
        return AdminMysteryBox.from(box, catalog.variantRefs(box.variantIds()));
    }
}
