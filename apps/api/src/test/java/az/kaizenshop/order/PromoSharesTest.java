package az.kaizenshop.order;

import static org.assertj.core.api.Assertions.assertThat;

import az.kaizenshop.cart.CartDtos.QuoteLine;
import az.kaizenshop.catalog.StockStatus;
import az.kaizenshop.promotion.PromoOutcome;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PromoSharesTest {

    @Test
    void aCodeForRegularPricesFallsOnRegularLinesOnly() {
        List<QuoteLine> lines = List.of(line("50.00", "10.00"), line("20.00", "0.00"), line("10.00", "0.00"));

        assertThat(PromoShares.split(lines, promo("3.00", false)))
                .containsExactly(money("0.00"), money("2.00"), money("1.00"));
    }

    @Test
    void aCodeForEverythingFollowsWhatIsLeftAfterCampaigns() {
        List<QuoteLine> lines = List.of(line("50.00", "10.00"), line("20.00", "0.00"));

        assertThat(PromoShares.split(lines, promo("6.00", true))).containsExactly(money("4.00"), money("2.00"));
    }

    @Test
    void roundingNeverLosesAQepik() {
        List<QuoteLine> lines = List.of(line("0.10", "0.00"), line("0.10", "0.00"), line("0.10", "0.00"));

        assertThat(PromoShares.split(lines, promo("0.10", true)))
                .containsExactly(money("0.03"), money("0.04"), money("0.03"));
        assertThat(PromoShares.split(lines, null)).containsOnly(money("0.00"));
    }

    private static BigDecimal money(String amount) {
        return new BigDecimal(amount);
    }

    private static PromoOutcome promo(String discount, boolean withCampaigns) {
        return new PromoOutcome("CODE", money(discount), null, withCampaigns);
    }

    private static QuoteLine line(String total, String discount) {
        return new QuoteLine(
                UUID.randomUUID(),
                UUID.randomUUID(),
                "slug",
                "Name",
                "",
                null,
                money(total),
                1,
                money(total),
                money(discount),
                null,
                null,
                1,
                StockStatus.IN_STOCK);
    }
}
