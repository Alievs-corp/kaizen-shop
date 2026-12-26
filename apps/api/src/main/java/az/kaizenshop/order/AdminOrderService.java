package az.kaizenshop.order;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.PlainText;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.order.AdminOrderDtos.AdminOrderDetail;
import az.kaizenshop.order.AdminOrderDtos.AdminOrderRow;
import az.kaizenshop.order.AdminOrderDtos.AdminOrderStep;
import az.kaizenshop.order.AdminOrderDtos.StatusChange;
import az.kaizenshop.order.OrderDtos.OrderDetail;
import az.kaizenshop.user.UserService;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminOrderService {

    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"));
    private static final Map<String, String> COLUMNS = Map.of(
            "number", "number", "total", "total", "status", "status", "name", "contactName", "created", "createdAt");
    private static final Set<OrderStatus> BY_STAFF = Set.of(
            OrderStatus.PREPARING, OrderStatus.SHIPPED, OrderStatus.READY, OrderStatus.COMPLETED, OrderStatus.CANCELLED);

    private final OrderRepository orders;
    private final OrderEventRepository history;
    private final OrderLifecycle lifecycle;
    private final UserService users;
    private final AuditService audit;

    public AdminOrderService(
            OrderRepository orders,
            OrderEventRepository history,
            OrderLifecycle lifecycle,
            UserService users,
            AuditService audit) {
        this.orders = orders;
        this.history = history;
        this.lifecycle = lifecycle;
        this.users = users;
        this.audit = audit;
    }

    public record Filter(
            String query,
            OrderStatus status,
            Fulfilment fulfilment,
            UUID branchId,
            UUID userId,
            Instant from,
            Instant to) {
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminOrderRow> list(Filter filter, String sort, Integer page, Integer size) {
        return PageResponse.of(
                orders.findAll(
                        matching(filter), PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, NEWEST))),
                AdminOrderRow::from);
    }

    @Transactional(readOnly = true)
    public AdminOrderDetail get(UUID id) {
        return detail(orders.findById(id).orElseThrow(() -> ApiException.notFound("Order not found")));
    }

    @Transactional
    public AdminOrderDetail change(UUID actorId, UUID id, StatusChange change) {
        if (!BY_STAFF.contains(change.status())) {
            throw ApiException.invalid("status", "This status is set by the payment");
        }
        Order order = lifecycle.lock(id);
        OrderStatus before = order.getStatus();
        String note = change.note() == null || change.note().isBlank() ? null : PlainText.clean(change.note());
        lifecycle.change(order, change.status(), actorId, note);
        audit.record(
                "ORDER_STATUS",
                "Order",
                id,
                Map.of("status", before),
                note == null ? Map.of("status", change.status()) : Map.of("status", change.status(), "note", note));
        return detail(order);
    }

    private AdminOrderDetail detail(Order order) {
        List<OrderEvent> events = history.findByOrderIdOrderByStep(order.getId());
        Map<UUID, String> names = users.namesOf(events.stream()
                .map(OrderEvent::getActorId)
                .filter(id -> id != null)
                .collect(Collectors.toSet()));
        return new AdminOrderDetail(
                OrderDetail.from(order, events),
                order.getUserId(),
                BY_STAFF.stream()
                        .filter(next -> order.getStatus().canBecome(next, order.getFulfilment()))
                        .sorted()
                        .toList(),
                events.stream()
                        .map(event -> new AdminOrderStep(
                                event.getStatus(),
                                event.getActorId(),
                                event.getActorId() == null ? null : names.get(event.getActorId()),
                                event.getNote(),
                                event.getCreatedAt()))
                        .toList());
    }

    private static Specification<Order> matching(Filter filter) {
        return (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filter.status() != null) {
                predicates.add(cb.equal(root.get("status"), filter.status()));
            }
            if (filter.fulfilment() != null) {
                predicates.add(cb.equal(root.get("fulfilment"), filter.fulfilment()));
            }
            if (filter.branchId() != null) {
                predicates.add(cb.equal(root.get("branchId"), filter.branchId()));
            }
            if (filter.userId() != null) {
                predicates.add(cb.equal(root.get("userId"), filter.userId()));
            }
            if (filter.from() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), filter.from()));
            }
            if (filter.to() != null) {
                predicates.add(cb.lessThan(root.get("createdAt"), filter.to()));
            }
            if (filter.query() != null && !filter.query().isBlank()) {
                String digits = filter.query().replaceAll("\\D", "").replaceFirst("^0+", "");
                Predicate name = SearchText.matches(cb, root.get("contactName"), filter.query());
                predicates.add(digits.isEmpty()
                        ? name
                        : cb.or(
                                name,
                                cb.like(root.get("contactPhone"), "%" + digits + "%"),
                                cb.like(root.get("number").as(String.class), digits + "%")));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
