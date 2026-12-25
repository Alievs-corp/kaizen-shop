package az.kaizenshop.mysterybox;

import az.kaizenshop.catalog.CatalogDtos.FranchiseResponse;
import az.kaizenshop.catalog.CatalogDtos.VariantRef;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.mysterybox.MysteryBoxDtos.BoughtBox;
import az.kaizenshop.mysterybox.MysteryBoxDtos.BoxDetail;
import az.kaizenshop.mysterybox.MysteryBoxDtos.BoxSummary;
import az.kaizenshop.mysterybox.MysteryBoxDtos.OwnBox;
import az.kaizenshop.mysterybox.MysteryBoxDtos.PossibleItem;
import az.kaizenshop.mysterybox.MysteryBoxDtos.RevealedItem;
import az.kaizenshop.mysterybox.MysteryBoxDtos.Theme;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class MysteryBoxService {

    private final MysteryBoxRepository boxes;
    private final MysteryBoxSaleRepository sales;
    private final CatalogService catalog;

    public MysteryBoxService(MysteryBoxRepository boxes, MysteryBoxSaleRepository sales, CatalogService catalog) {
        this.boxes = boxes;
        this.sales = sales;
        this.catalog = catalog;
    }

    public List<BoxSummary> list() {
        List<MysteryBox> active = boxes.findByActiveTrueOrderBySortOrderAscSlugAsc();
        Map<UUID, VariantRef> variants = catalog.variantRefs(
                active.stream().flatMap(box -> box.variantIds().stream()).collect(Collectors.toSet()));
        Map<UUID, FranchiseResponse> themes = themes();
        return active.stream().map(box -> summary(box, variants, themes)).toList();
    }

    public BoxDetail detail(String slug) {
        MysteryBox box = boxes.findBySlug(slug)
                .filter(MysteryBox::isActive)
                .orElseThrow(() -> ApiException.notFound("Mystery box not found"));
        Map<UUID, VariantRef> variants = catalog.variantRefs(box.variantIds());
        List<PossibleItem> possible = variants.values().stream()
                .filter(VariantRef::inStock)
                .map(PossibleItem::from)
                .distinct()
                .sorted(Comparator.comparing(PossibleItem::slug))
                .toList();
        return new BoxDetail(summary(box, variants, themes()), box.getDescription().current(), possible);
    }

    public PageResponse<OwnBox> bought(UUID userId, Integer page, Integer size) {
        Sort newest = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));
        Page<MysteryBoxSale> found = sales.findByUserIdAndStatusNot(
                userId, MysteryBoxSaleStatus.CANCELLED, PageResponse.request(page, size, newest));
        Map<UUID, MysteryBox> byId = boxes
                .findAllById(found.stream().map(MysteryBoxSale::getBoxId).collect(Collectors.toSet()))
                .stream()
                .collect(Collectors.toMap(MysteryBox::getId, Function.identity()));
        return PageResponse.of(found, sale -> new OwnBox(
                sale.getId(),
                BoughtBox.from(byId.get(sale.getBoxId())),
                Money.of(sale.getPrice()),
                sale.getStatus(),
                revealed(sale),
                sale.getCreatedAt()));
    }

    private static List<RevealedItem> revealed(MysteryBoxSale sale) {
        if (sale.getStatus() != MysteryBoxSaleStatus.DELIVERED) {
            return null;
        }
        return sale.getItems().stream()
                .map(RevealedItem::from)
                .sorted(Comparator.comparing(RevealedItem::name).thenComparing(RevealedItem::variantName))
                .toList();
    }

    private Map<UUID, FranchiseResponse> themes() {
        return catalog.franchises().stream()
                .collect(Collectors.toMap(FranchiseResponse::id, Function.identity()));
    }

    private static BoxSummary summary(
            MysteryBox box, Map<UUID, VariantRef> variants, Map<UUID, FranchiseResponse> themes) {
        long inStock = box.variantIds().stream()
                .map(variants::get)
                .filter(variant -> variant != null && variant.inStock())
                .count();
        return new BoxSummary(
                box.getId(),
                box.getSlug(),
                box.getName().current(),
                box.getFranchiseId() == null ? null : Theme.from(themes.get(box.getFranchiseId())),
                box.getAccent(),
                box.getImageUrl(),
                Money.of(box.getPrice()),
                Money.of(box.getApproximateValue()),
                box.getItemCount(),
                box.getSeriesLimit(),
                box.remaining(),
                !box.seriesSoldOut() && inStock >= box.getItemCount());
    }
}
