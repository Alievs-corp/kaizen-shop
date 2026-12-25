package az.kaizenshop.mysterybox;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.security.Role;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.support.TransactionTemplate;

class MysteryBoxSalesTest extends MysteryBoxTest {

    private static final int BUYERS = 16;

    @Autowired
    private MysteryBoxSales sales;

    @Autowired
    private TransactionTemplate transactions;

    @Test
    void aLimitedSeriesNeverOversells() throws Exception {
        UUID box = box("limited", variants(4, 100), b -> b.setSeriesLimit(5));
        assertThat(buyAtOnce(() -> sales.sell(UUID.randomUUID(), box, aylin))).isEqualTo(5);
        assertThat(sold(box)).isEqualTo(5);
        assertThat(count("mystery_box_sales")).isEqualTo(5);
        assertThat(totalStock()).isEqualTo(400 - 10);
    }

    @Test
    void contentsNeverOversellTheirStock() throws Exception {
        UUID box = box("scarce", variants(2, 3), b -> {
        });
        assertThat(buyAtOnce(() -> sales.sell(UUID.randomUUID(), box, aylin))).isEqualTo(3);
        assertThat(totalStock()).isZero();
        assertThat(count("mystery_box_sale_items")).isEqualTo(6);
    }

    @Test
    void theSameReferenceSellsOneBox() throws Exception {
        UUID box = box("box", variants(3, 100), b -> {
        });
        UUID reference = UUID.randomUUID();
        assertThat(buyAtOnce(() -> sales.sell(reference, box, aylin))).isEqualTo(BUYERS);
        assertThat(sold(box)).isEqualTo(1);
        assertThat(totalStock()).isEqualTo(298);

        UUID murad = user("+994501112244");
        assertConflict(() -> sales.sell(reference, box, murad));
        sales.cancel(reference);
        assertConflict(() -> sales.sell(reference, box, aylin));
    }

    @Test
    void aCountReadBeforeTheLockIsNotTrusted() {
        UUID box = box("limited", variants(3, 10), b -> b.setSeriesLimit(2));
        assertConflict(() -> transactions.executeWithoutResult(status -> {
            assertThat(boxes.findById(box).orElseThrow().getSoldCount()).isZero();
            jdbc.update("update mystery_boxes set sold_count = 2 where id = ?", box);
            sales.sell(UUID.randomUUID(), box, aylin);
        }));
    }

    @Test
    void cancellingReturnsTheBoxAndItsStockOnce() {
        UUID box = box("limited", variants(2, 1), b -> b.setSeriesLimit(1));
        UUID reference = UUID.randomUUID();
        sales.sell(reference, box, aylin);
        assertConflict(() -> sales.sell(UUID.randomUUID(), box, aylin));
        sales.cancel(reference);
        sales.cancel(reference);
        assertThat(sold(box)).isZero();
        assertThat(totalStock()).isEqualTo(2);
        assertConflict(() -> sales.markDelivered(reference));

        UUID second = UUID.randomUUID();
        sales.sell(second, box, aylin);
        sales.markDelivered(second);
        sales.markDelivered(second);
        assertConflict(() -> sales.cancel(second));
        assertThat(totalStock()).isZero();
    }

    @Test
    void sellsDistinctItemsThatAreOnSaleAndFavoursHeavierOnes() {
        List<UUID> ids = variants(4, 1000);
        jdbc.update("update product_variants set active = false where id = ?", ids.get(0));
        UUID box = box("weighted", List.of(), b -> {
            b.setItemCount(1);
            b.getPool().add(new PoolItem(ids.get(0), 100));
            b.getPool().add(new PoolItem(ids.get(1), 100));
            b.getPool().add(new PoolItem(ids.get(2), 1));
        });
        for (int i = 0; i < 100; i++) {
            sales.sell(UUID.randomUUID(), box, aylin);
        }
        Map<UUID, Integer> stock = new HashMap<>();
        jdbc.query("select id, stock from product_variants", row -> {
            stock.put(row.getObject(1, UUID.class), row.getInt(2));
        });
        assertThat(stock.get(ids.get(0))).isEqualTo(1000);
        assertThat(stock.get(ids.get(3))).isEqualTo(1000);
        assertThat(stock.get(ids.get(1))).isLessThan(950);
    }

    @Test
    void refusesHiddenUnknownAndEmptyBoxes() {
        UUID hidden = box("hidden", variants(2, 1), b -> b.setActive(false));
        UUID empty = box("empty", variants(1, 1), b -> {
        });
        assertThatThrownBy(() -> sales.sell(UUID.randomUUID(), hidden, aylin)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> sales.sell(UUID.randomUUID(), UUID.randomUUID(), aylin)).isInstanceOf(ApiException.class);
        assertConflict(() -> sales.sell(UUID.randomUUID(), empty, aylin));
        assertThat(count("mystery_box_sales")).isZero();
    }

    @Test
    void shoppersReadContentsOnlyAfterDelivery() throws Exception {
        UUID box = box("box", variants(2, 5), b -> {
        });
        UUID reference = UUID.randomUUID();
        sales.sell(reference, box, aylin);

        mine(aylin)
                .andExpect(jsonPath("$.data.content[0].status").value("SOLD"))
                .andExpect(jsonPath("$.data.content[0].box.slug").value("box"))
                .andExpect(jsonPath("$.data.content[0].price").value("25.00"))
                .andExpect(jsonPath("$.data.content[0].items").value(Matchers.nullValue()))
                .andExpect(content().string(Matchers.not(Matchers.containsString("item-"))));
        mine(user("+994501112244")).andExpect(jsonPath("$.data.totalElements").value(0));
        mvc.perform(get("/me/mystery-boxes")).andExpect(status().isUnauthorized());

        sales.markDelivered(reference);
        mine(aylin)
                .andExpect(jsonPath("$.data.content[0].status").value("DELIVERED"))
                .andExpect(jsonPath("$.data.content[0].items.length()").value(2))
                .andExpect(jsonPath("$.data.content[0].items[0].name").value("item-0 ru"));
    }

    private ResultActions mine(UUID userId) throws Exception {
        return mvc.perform(get("/me/mystery-boxes")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "ru")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + jwt.issueAccess(userId, Role.CUSTOMER).token()))
                .andExpect(status().isOk());
    }

    private static int buyAtOnce(Callable<UUID> purchase) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        int bought = 0;
        try (ExecutorService pool = Executors.newFixedThreadPool(BUYERS)) {
            List<Future<Boolean>> attempts = new ArrayList<>();
            for (int i = 0; i < BUYERS; i++) {
                attempts.add(pool.submit(() -> {
                    start.await();
                    try {
                        purchase.call();
                        return true;
                    } catch (ApiException e) {
                        assertThat(e.getStatus()).isEqualTo(HttpStatus.CONFLICT);
                        return false;
                    }
                }));
            }
            start.countDown();
            for (Future<Boolean> attempt : attempts) {
                bought += attempt.get() ? 1 : 0;
            }
        }
        return bought;
    }

    private static void assertConflict(Runnable action) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(
                        ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.CONFLICT));
    }
}
