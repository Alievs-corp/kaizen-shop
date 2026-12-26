package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.time.Instant;

final class Discounts {

    private static final BigDecimal FULL = new BigDecimal("100");

    private Discounts() {
    }

    static BigDecimal of(DiscountType type, BigDecimal value, BigDecimal base) {
        BigDecimal discount = type == DiscountType.PERCENT ? Money.percent(base, value) : Money.of(value);
        return discount.min(base);
    }

    static void validate(DiscountType type, BigDecimal value) {
        if (type == DiscountType.PERCENT && value.compareTo(FULL) > 0) {
            throw ApiException.invalid("discountValue", "A percentage cannot be above 100");
        }
    }

    static void validatePeriod(Instant startsAt, Instant endsAt) {
        if (endsAt != null && !endsAt.isAfter(startsAt)) {
            throw ApiException.invalid("endsAt", "Must be after the start");
        }
    }
}
