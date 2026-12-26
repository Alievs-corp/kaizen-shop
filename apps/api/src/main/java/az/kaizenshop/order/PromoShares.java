package az.kaizenshop.order;

import az.kaizenshop.cart.CartDtos.QuoteLine;
import az.kaizenshop.common.Money;
import az.kaizenshop.promotion.PromoOutcome;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

final class PromoShares {

    private PromoShares() {
    }

    static List<BigDecimal> split(List<QuoteLine> lines, PromoOutcome promo) {
        List<BigDecimal> bases = lines.stream()
                .map(line -> takesPromo(line, promo) ? line.lineTotal().subtract(line.discount()) : Money.zero())
                .toList();
        BigDecimal whole = bases.stream().reduce(Money.zero(), BigDecimal::add);
        BigDecimal discount = promo == null ? Money.zero() : promo.discount();
        List<BigDecimal> shares = new ArrayList<>();
        BigDecimal covered = Money.zero();
        BigDecimal given = Money.zero();
        for (BigDecimal base : bases) {
            covered = covered.add(base);
            BigDecimal due = Money.part(discount, covered, whole);
            shares.add(due.subtract(given));
            given = due;
        }
        return shares;
    }

    private static boolean takesPromo(QuoteLine line, PromoOutcome promo) {
        return promo != null && (promo.withCampaigns() || line.discount().signum() == 0);
    }
}
