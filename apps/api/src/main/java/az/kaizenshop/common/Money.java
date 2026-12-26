package az.kaizenshop.common;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;

public final class Money {

    public static final String CURRENCY = "AZN";
    public static final int SCALE = 2;
    private static final int PERCENT_DIGITS = 2;

    private Money() {
    }

    public static BigDecimal zero() {
        return BigDecimal.ZERO.setScale(SCALE);
    }

    public static BigDecimal of(BigDecimal value) {
        return value == null ? zero() : value.setScale(SCALE, RoundingMode.HALF_UP);
    }

    public static BigDecimal of(String value) {
        return of(new BigDecimal(value));
    }

    public static BigDecimal nullable(BigDecimal value) {
        return value == null ? null : of(value);
    }

    public static BigDecimal times(BigDecimal unitPrice, int quantity) {
        return of(unitPrice.multiply(BigDecimal.valueOf(quantity)));
    }

    public static BigDecimal percent(BigDecimal value, BigDecimal percent) {
        return of(share(value, percent));
    }

    public static BigDecimal percentDown(BigDecimal value, BigDecimal percent) {
        return share(value, percent).setScale(SCALE, RoundingMode.DOWN);
    }

    public static BigDecimal part(BigDecimal value, BigDecimal portion, BigDecimal whole) {
        return whole.signum() == 0 ? zero() : of(value.multiply(portion).divide(whole, MathContext.DECIMAL64));
    }

    private static BigDecimal share(BigDecimal value, BigDecimal percent) {
        return value.multiply(percent).movePointLeft(PERCENT_DIGITS);
    }
}
