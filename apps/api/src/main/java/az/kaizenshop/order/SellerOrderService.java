package az.kaizenshop.order;

import az.kaizenshop.common.PageResponse;
import az.kaizenshop.seller.SellerService;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SellerOrderService {

    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("number"));

    private final OrderRepository orders;
    private final SellerService sellers;

    public SellerOrderService(OrderRepository orders, SellerService sellers) {
        this.orders = orders;
        this.sellers = sellers;
    }

    public record SoldOrder(
            long orderNumber, Instant orderedAt, OrderStatus status, Fulfilment fulfilment, List<SoldItem> items) {
    }

    public record SoldItem(UUID lineId, String name, String variantName, String image, int quantity) {

        static SoldItem from(OrderLine line) {
            return new SoldItem(
                    line.getId(),
                    line.getProductName().current(),
                    line.getVariantName().current(),
                    line.getImageUrl(),
                    line.getQuantity());
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<SoldOrder> list(
            UUID ownerId, String query, OrderStatus status, Instant from, Instant to, Integer page, Integer size) {
        UUID sellerId = sellers.idOf(ownerId);
        Page<Order> found = orders.findAll(
                soldBy(sellerId, query, status, from, to), PageResponse.request(page, size, NEWEST));
        List<UUID> ids = found.stream().map(Order::getId).toList();
        Map<UUID, List<OrderLine>> lines = ids.isEmpty()
                ? Map.of()
                : orders.findLinesSoldBy(sellerId, ids).stream()
                        .collect(Collectors.groupingBy(line -> line.getOrder().getId()));
        return PageResponse.of(
                found,
                order -> new SoldOrder(
                        order.getNumber(),
                        order.getCreatedAt(),
                        order.getStatus(),
                        order.getFulfilment(),
                        lines.getOrDefault(order.getId(), List.of()).stream().map(SoldItem::from).toList()));
    }

    private static Specification<Order> soldBy(
            UUID sellerId, String query, OrderStatus status, Instant from, Instant to) {
        return (root, criteria, cb) -> {
            Subquery<Integer> own = criteria.subquery(Integer.class);
            Root<OrderLine> line = own.from(OrderLine.class);
            own.select(cb.literal(1))
                    .where(cb.equal(line.get("order"), root), cb.equal(line.get("sellerId"), sellerId));
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.exists(own));
            predicates.add(root.get("status").in(OrderStatus.SOLD));
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThan(root.get("createdAt"), to));
            }
            if (query != null && !query.isBlank()) {
                String digits = query.replaceAll("\\D", "");
                predicates.add(digits.isEmpty()
                        ? cb.disjunction()
                        : cb.like(root.get("number").as(String.class), digits + "%"));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
