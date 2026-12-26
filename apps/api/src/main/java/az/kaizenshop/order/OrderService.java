package az.kaizenshop.order;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.order.OrderDtos.OrderDetail;
import az.kaizenshop.order.OrderDtos.OrderRow;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));
    private static final int BATCH = 100;

    private final OrderRepository orders;
    private final OrderEventRepository history;
    private final OrderLifecycle lifecycle;
    private final TransactionTemplate transaction;
    private final Clock clock;

    public OrderService(
            OrderRepository orders,
            OrderEventRepository history,
            OrderLifecycle lifecycle,
            PlatformTransactionManager transactions,
            Clock clock) {
        this.orders = orders;
        this.history = history;
        this.lifecycle = lifecycle;
        this.transaction = new TransactionTemplate(transactions);
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderRow> list(UUID userId, Integer page, Integer size) {
        Page<Order> found = orders.findByUserId(userId, PageResponse.request(page, size, NEWEST));
        Map<UUID, List<OrderLine>> lines = orders.findLines(found.map(Order::getId).getContent()).stream()
                .collect(Collectors.groupingBy(line -> line.getOrder().getId()));
        return PageResponse.of(found, order -> OrderRow.from(order, lines.getOrDefault(order.getId(), List.of())));
    }

    @Transactional(readOnly = true)
    public OrderDetail get(UUID userId, UUID id) {
        return OrderDetail.from(own(userId, id), history.findByOrderIdOrderByStep(id));
    }

    @Transactional
    public OrderDetail cancel(UUID userId, UUID id) {
        own(userId, id);
        Order order = lifecycle.lock(id);
        if (order.getStatus() != OrderStatus.CANCELLED) {
            lifecycle.change(order, OrderStatus.CANCELLED, userId, null);
        }
        return OrderDetail.from(order, history.findByOrderIdOrderByStep(id));
    }

    @Transactional
    public boolean markPaid(UUID id) {
        Order order = lifecycle.lock(id);
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT) {
            lifecycle.change(order, OrderStatus.PAID, null, null);
        }
        return order.getStatus().bought();
    }

    public void expireOverdue() {
        for (UUID id : orders.findOverdue(Instant.now(clock), PageRequest.of(0, BATCH))) {
            try {
                transaction.executeWithoutResult(status -> expire(id));
            } catch (RuntimeException e) {
                log.error("Order {} could not be expired", id, e);
            }
        }
    }

    private void expire(UUID id) {
        Order order = lifecycle.lock(id);
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT
                && !order.getReservedUntil().isAfter(Instant.now(clock))) {
            lifecycle.change(order, OrderStatus.EXPIRED, null, null);
        }
    }

    private Order own(UUID userId, UUID id) {
        return orders.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Order not found"));
    }
}
