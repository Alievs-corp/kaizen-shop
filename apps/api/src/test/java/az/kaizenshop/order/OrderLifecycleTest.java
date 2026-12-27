package az.kaizenshop.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.review.PurchaseHistory;
import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import tools.jackson.databind.JsonNode;

class OrderLifecycleTest extends OrderTest {

    @Autowired
    private PurchaseHistory purchases;

    private User aysel;
    private UUID branch;
    private UUID figure;

    @BeforeEach
    void seed() throws Exception {
        aysel = customer(1);
        branch = branch();
        figure = item("figure", "20.00", 5);
    }

    @ParameterizedTest
    @EnumSource(Fulfilment.class)
    void theStatesFollowOnePath(Fulfilment fulfilment) {
        OrderStatus middle = fulfilment == Fulfilment.DELIVERY ? OrderStatus.SHIPPED : OrderStatus.READY;
        Map<OrderStatus, List<OrderStatus>> allowed = Map.of(
                OrderStatus.PENDING_PAYMENT, List.of(OrderStatus.PAID, OrderStatus.CANCELLED, OrderStatus.EXPIRED),
                OrderStatus.PAID, List.of(OrderStatus.PREPARING, OrderStatus.REFUNDED),
                OrderStatus.PREPARING, List.of(middle, OrderStatus.REFUNDED),
                OrderStatus.SHIPPED, List.of(OrderStatus.COMPLETED, OrderStatus.REFUNDED),
                OrderStatus.READY, List.of(OrderStatus.COMPLETED, OrderStatus.REFUNDED),
                OrderStatus.COMPLETED, List.of(OrderStatus.REFUNDED));
        for (OrderStatus from : OrderStatus.values()) {
            for (OrderStatus to : OrderStatus.values()) {
                assertThat(from.canBecome(to, fulfilment))
                        .as(from + " to " + to)
                        .isEqualTo(allowed.getOrDefault(from, List.of()).contains(to));
            }
        }
    }

    @Test
    void anUnpaidOrderExpiresAndGivesTheStockBackOnce() throws Exception {
        bonuses(aysel, "5");
        Map<String, Object> request = pickup(branch, "35.00", Map.of(figure, 2));
        request.put("bonuses", "5");
        UUID id = id(place(aysel, request));

        orders.expireOverdue();
        assertThat(order(aysel, id).get("status").asString()).isEqualTo("PENDING_PAYMENT");

        shift("orders", "reserved_until", id, -1);
        orders.expireOverdue();
        orders.expireOverdue();
        assertThat(order(aysel, id).get("status").asString()).isEqualTo("EXPIRED");
        assertThat(stock(figure)).isEqualTo(5);
        assertThat(balance(aysel)).isEqualTo("5.00");
        assertThat(orders.markPaid(id)).isFalse();
        assertThat(stock(figure)).isEqualTo(5);
    }

    @Test
    void payingAndExpiringAtOnceHasOneOutcome() throws Exception {
        for (int round = 0; round < 5; round++) {
            UUID id = id(place(aysel, pickup(branch, "20.00", Map.of(figure, 1))));
            shift("orders", "reserved_until", id, -1);
            List<Integer> answers = together(List.of(
                    () -> orders.markPaid(id) ? 1 : 0,
                    () -> {
                        orders.expireOverdue();
                        return 0;
                    }));
            boolean paid = answers.getFirst() == 1;
            assertThat(order(aysel, id).get("status").asString()).isEqualTo(paid ? "PAID" : "EXPIRED");
            assertThat(stock(figure)).isEqualTo(paid ? 4 : 5);
            jdbc.update("update product_variants set stock = 5 where id = ?", figure);
        }
    }

    @Test
    void cancellingTwiceOrTogetherGivesTheStockBackOnce() throws Exception {
        UUID id = id(place(aysel, pickup(branch, "40.00", Map.of(figure, 2))));
        String token = "Bearer " + accessToken(aysel.getId(), Role.CUSTOMER);
        List<Integer> answers = together(Collections.nCopies(4, () -> mvc.perform(
                        post(MINE + "/" + id + "/cancel").header(HttpHeaders.AUTHORIZATION, token))
                .andReturn()
                .getResponse()
                .getStatus()));

        assertThat(answers).containsOnly(200);
        assertThat(stock(figure)).isEqualTo(5);
        assertThat(order(aysel, id).get("history")).hasSize(2);
    }

    @Test
    void staffCanCancelAnUnpaidOrder() throws Exception {
        UUID id = id(place(aysel, pickup(branch, "20.00", Map.of(figure, 1))));
        move(id, "CANCELLED", 200);
        assertThat(order(aysel, id).get("status").asString()).isEqualTo("CANCELLED");
        assertThat(stock(figure)).isEqualTo(5);
    }

    @Test
    void payingEarnsBonusesOnceAndCountsAsAPurchase() throws Exception {
        bonuses(aysel, "1");
        UUID product = jdbc.queryForObject("select product_id from product_variants where id = ?", UUID.class, figure);
        UUID id = id(place(aysel, pickup(branch, "20.00", Map.of(figure, 1))));
        assertThat(purchases.hasBought(aysel.getId(), product)).isFalse();

        assertThat(orders.markPaid(id)).isTrue();
        assertThat(orders.markPaid(id)).isTrue();
        assertThat(balance(aysel)).isEqualTo("2.00");
        assertThat(purchases.hasBought(aysel.getId(), product)).isTrue();
        assertThat(purchases.hasBoughtAnything(aysel.getId())).isTrue();
        assertThat(purchases.hasBoughtAnything(customer(2).getId())).isFalse();
        mvc.perform(by(aysel, post(MINE + "/" + id + "/cancel"))).andExpect(status().isConflict());
    }

    @Test
    void staffTakeAnOrderToItsEndAndTheShopperIsTold() throws Exception {
        UUID id = id(place(aysel, pickup(branch, "20.00", Map.of(figure, 1))));
        move(id, "PREPARING", 409);
        move(id, "PAID", 400);
        move(id, "REFUNDED", 400);
        orders.markPaid(id);
        assertThat(data(as(Role.STAFF, get(ADMIN + "/" + id)), 200).get("next").get(0).asString())
                .isEqualTo("PREPARING");
        move(id, "PREPARING", 200);
        move(id, "SHIPPED", 409);
        move(id, "READY", 200);
        move(id, "COMPLETED", 200);
        move(id, "CANCELLED", 409);

        JsonNode news = data(by(aysel, get("/notifications")), 200).get("content");
        assertThat(news).hasSize(4);
        assertThat(news.get(0).get("kind").asString()).isEqualTo("ORDER_STATUS");
        assertThat(news.get(0).at("/order/id").asString()).isEqualTo(id.toString());
        assertThat(jdbc.queryForObject(
                        "select count(*) from audit_logs where action = 'ORDER_STATUS'", Integer.class))
                .isEqualTo(3);
        JsonNode steps = data(as(Role.STAFF, get(ADMIN + "/" + id)), 200).get("steps");
        assertThat(steps).hasSize(5);
        assertThat(steps.get(2).get("note").asString()).isEqualTo("Note");
    }

    @Test
    void shoppersSeeOnlyTheirOwnOrders() throws Exception {
        UUID id = id(place(aysel, pickup(branch, "20.00", Map.of(figure, 1))));
        User murad = customer(2);
        mvc.perform(by(murad, get(MINE + "/" + id))).andExpect(status().isNotFound());
        mvc.perform(by(murad, post(MINE + "/" + id + "/cancel"))).andExpect(status().isNotFound());
        assertThat(data(by(murad, get(MINE)), 200).get("totalElements").asInt()).isZero();
        JsonNode mine = data(by(aysel, get(MINE)), 200);
        assertThat(mine.get("totalElements").asInt()).isEqualTo(1);
        assertThat(mine.at("/content/0/itemCount").asInt()).isEqualTo(1);
        assertThat(stock(figure)).isEqualTo(4);
    }

    @Test
    void staffFindOrders() throws Exception {
        UUID zone = zone("5.00", null);
        JsonNode first = place(aysel, pickup(branch, "20.00", Map.of(figure, 1)));
        place(customer(2), delivery(zone, "45.00", Map.of(figure, 2)));

        assertThat(found("")).isEqualTo(2);
        assertThat(found("?q=" + first.get("number").asString())).isEqualTo(1);
        assertThat(found("?q=050 111 22 33")).isEqualTo(2);
        assertThat(found("?q=ayse")).isEqualTo(2);
        assertThat(found("?fulfilment=DELIVERY")).isEqualTo(1);
        assertThat(found("?branchId=" + branch)).isEqualTo(1);
        assertThat(found("?userId=" + aysel.getId())).isEqualTo(1);
        assertThat(found("?status=PAID")).isZero();
        assertThat(found("?from=" + in(-1) + "&to=" + in(1))).isEqualTo(2);
        assertThat(found("?from=" + in(1))).isZero();
        assertThat(data(as(Role.STAFF, get(ADMIN + "?sort=total_desc")), 200).at("/content/0/total").asString())
                .isEqualTo("45.00");
    }

    @Test
    void onlyAdministratorsChangeDeliveryZones() throws Exception {
        UUID zone = zone("5.00", null);
        Map<String, Object> change = Map.of("name", text("Gəncə"), "fee", "7.50", "active", true);
        mvc.perform(as(Role.STAFF, body(put("/admin/delivery-zones/" + zone), change)))
                .andExpect(status().isForbidden());
        assertThat(data(as(Role.ADMIN, body(put("/admin/delivery-zones/" + zone), change)), 200).get("fee").asString())
                .isEqualTo("7.50");
        assertThat(data(as(Role.STAFF, get("/admin/delivery-zones")), 200)).hasSize(1);
        mvc.perform(as(
                        Role.ADMIN,
                        body(
                                post("/admin/delivery-zones"),
                                Map.of("name", text("X"), "fee", "-1", "active", true))))
                .andExpect(status().isBadRequest());
    }

    private void move(UUID id, String next, int expected) throws Exception {
        mvc.perform(as(Role.STAFF, body(patch(ADMIN + "/" + id + "/status"), Map.of("status", next, "note", "Note"))))
                .andExpect(status().is(expected));
    }

    private int found(String query) throws Exception {
        return data(as(Role.STAFF, get(ADMIN + query)), 200).get("totalElements").asInt();
    }
}
