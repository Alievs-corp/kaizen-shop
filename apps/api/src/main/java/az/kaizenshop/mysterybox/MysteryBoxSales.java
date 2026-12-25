package az.kaizenshop.mysterybox;

import az.kaizenshop.catalog.VariantStock;
import az.kaizenshop.catalog.VariantStock.StockedVariant;
import az.kaizenshop.common.ApiException;
import jakarta.persistence.EntityManager;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MysteryBoxSales {

    private final MysteryBoxRepository boxes;
    private final MysteryBoxSaleRepository sales;
    private final VariantStock stock;
    private final EntityManager entityManager;
    private final SecureRandom random = new SecureRandom();

    public MysteryBoxSales(
            MysteryBoxRepository boxes,
            MysteryBoxSaleRepository sales,
            VariantStock stock,
            EntityManager entityManager) {
        this.boxes = boxes;
        this.sales = sales;
        this.stock = stock;
        this.entityManager = entityManager;
    }

    @Transactional
    public UUID sell(UUID reference, UUID boxId, UUID userId) {
        MysteryBox box = lock(boxId);
        MysteryBoxSale earlier = sales.findByReference(reference).orElse(null);
        if (earlier != null) {
            return repeated(earlier, boxId, userId);
        }
        if (!box.isActive()) {
            throw ApiException.notFound("Mystery box not found");
        }
        if (box.seriesSoldOut()) {
            throw ApiException.conflict("This series is sold out");
        }
        List<StockedVariant> contents = draw(box);
        stock.takeOneOfEach(contents.stream().map(StockedVariant::variantId).toList());
        box.setSoldCount(box.getSoldCount() + 1);

        MysteryBoxSale sale = new MysteryBoxSale();
        sale.setReference(reference);
        sale.setBoxId(boxId);
        sale.setUserId(userId);
        sale.setPrice(box.getPrice());
        contents.forEach(item -> sale.getItems().add(new SoldItem(
                item.variantId(), item.productId(), item.productName(), item.variantName(), item.imageUrl())));
        return sales.saveAndFlush(sale).getId();
    }

    @Transactional
    public void cancel(UUID reference) {
        MysteryBox box = lock(boxOf(reference));
        MysteryBoxSale sale = find(reference);
        if (sale.getStatus() == MysteryBoxSaleStatus.CANCELLED) {
            return;
        }
        if (sale.getStatus() == MysteryBoxSaleStatus.DELIVERED) {
            throw ApiException.conflict("A delivered box cannot be cancelled");
        }
        sale.setStatus(MysteryBoxSaleStatus.CANCELLED);
        box.setSoldCount(box.getSoldCount() - 1);
        stock.putBackOneOfEach(sale.getItems().stream().map(SoldItem::variantId).toList());
    }

    @Transactional
    public void markDelivered(UUID reference) {
        lock(boxOf(reference));
        MysteryBoxSale sale = find(reference);
        if (sale.getStatus() == MysteryBoxSaleStatus.CANCELLED) {
            throw ApiException.conflict("A cancelled box cannot be delivered");
        }
        sale.setStatus(MysteryBoxSaleStatus.DELIVERED);
    }

    private static UUID repeated(MysteryBoxSale sale, UUID boxId, UUID userId) {
        boolean same = sale.getBoxId().equals(boxId) && sale.getUserId().equals(userId);
        if (!same || sale.getStatus() == MysteryBoxSaleStatus.CANCELLED) {
            throw ApiException.conflict("Reference already used");
        }
        return sale.getId();
    }

    private List<StockedVariant> draw(MysteryBox box) {
        List<StockedVariant> candidates = new ArrayList<>(stock.lockInStock(box.variantIds()));
        if (candidates.size() < box.getItemCount()) {
            throw ApiException.conflict("This box is sold out");
        }
        Map<UUID, Integer> weights =
                box.getPool().stream().collect(Collectors.toMap(PoolItem::variantId, PoolItem::weight));
        List<StockedVariant> drawn = new ArrayList<>();
        while (drawn.size() < box.getItemCount()) {
            int total = candidates.stream().mapToInt(item -> weights.get(item.variantId())).sum();
            int ticket = random.nextInt(total);
            int index = 0;
            while (ticket >= weights.get(candidates.get(index).variantId())) {
                ticket -= weights.get(candidates.get(index).variantId());
                index++;
            }
            drawn.add(candidates.remove(index));
        }
        return drawn;
    }

    private MysteryBox lock(UUID boxId) {
        MysteryBox box = boxes.lockById(boxId).orElseThrow(() -> ApiException.notFound("Mystery box not found"));
        entityManager.refresh(box);
        return box;
    }

    private MysteryBoxSale find(UUID reference) {
        return sales.findByReference(reference).orElseThrow(() -> ApiException.notFound("Sale not found"));
    }

    private UUID boxOf(UUID reference) {
        return sales.findBoxId(reference).orElseThrow(() -> ApiException.notFound("Sale not found"));
    }
}
