package az.kaizenshop.payment;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import az.kaizenshop.order.OrderTest;
import az.kaizenshop.security.Role;
import az.kaizenshop.user.User;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.JsonNode;

abstract class PaymentFlowTest extends OrderTest {

    @Autowired
    protected PaymentService payments;

    @Autowired
    protected RefundService refunds;

    protected User aysel;
    protected UUID branch;
    protected UUID figure;

    @BeforeEach
    void seedShop() throws Exception {
        aysel = customer(1);
        branch = branch();
        figure = item("figure", "20.00", 5);
    }

    protected UUID placed(String total, int quantity) throws Exception {
        return id(place(aysel, pickup(branch, total, Map.of(figure, quantity))));
    }

    protected String start(UUID order) throws Exception {
        return data(by(aysel, post(MINE + "/" + order + "/payment")), 200).get("url").asString();
    }

    protected String reference(UUID order) {
        return jdbc.queryForObject(
                "select reference from payments where order_id = ? order by created_at desc limit 1",
                String.class,
                order);
    }

    protected UUID payment(UUID order) {
        return jdbc.queryForObject(
                "select id from payments where order_id = ? order by created_at desc limit 1", UUID.class, order);
    }

    protected String paymentStatus(UUID payment) {
        return jdbc.queryForObject("select status from payments where id = ?", String.class, payment);
    }

    protected JsonNode callback(UUID payment, int expected) throws Exception {
        return data(post("/payments/" + payment + "/callback"), expected);
    }

    protected String state(UUID order) throws Exception {
        return order(aysel, order).get("status").asString();
    }

    protected UUID paid(String total, int quantity) throws Exception {
        UUID order = placed(total, quantity);
        pay(order);
        return order;
    }

    protected void pay(UUID order) throws Exception {
        start(order);
        provider.becomes(reference(order), PaymentProvider.State.PAID);
        callback(payment(order), 200);
    }

    protected static Map<String, Object> refund(String goods, String delivery) {
        Map<String, Object> request = new HashMap<>();
        request.put("requestId", UUID.randomUUID());
        request.put("goods", goods);
        request.put("delivery", delivery);
        request.put("reason", "Broken");
        return request;
    }

    protected JsonNode refund(UUID order, Map<String, Object> request, int expected) throws Exception {
        return data(as(Role.STAFF, body(post(ADMIN + "/" + order + "/refunds"), request)), expected);
    }

    protected JsonNode money(UUID order) throws Exception {
        return data(as(Role.STAFF, get(ADMIN + "/" + order + "/payments")), 200);
    }
}
