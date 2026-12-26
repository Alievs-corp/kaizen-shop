package az.kaizenshop.promotion;

import java.math.BigDecimal;

public record PromoBasis(BigDecimal total, BigDecimal regularTotal) {
}
