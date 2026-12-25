package az.kaizenshop.review;

import java.math.BigDecimal;
import java.math.RoundingMode;

public record ReviewScore(Long total, Long count) {

    BigDecimal average() {
        return count == 0
                ? BigDecimal.ZERO.setScale(2)
                : BigDecimal.valueOf(total).divide(BigDecimal.valueOf(count), 2, RoundingMode.HALF_UP);
    }
}
