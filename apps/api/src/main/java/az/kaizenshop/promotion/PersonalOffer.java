package az.kaizenshop.promotion;

import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.time.Instant;

public record PersonalOffer(
        String code,
        DiscountType discountType,
        BigDecimal discountValue,
        BigDecimal maxDiscount,
        BigDecimal minTotal,
        boolean withCampaigns,
        Instant endsAt) {

    static PersonalOffer from(PromoCode code) {
        return new PersonalOffer(
                code.getCode(),
                code.getDiscountType(),
                Money.of(code.getDiscountValue()),
                Money.nullable(code.getMaxDiscount()),
                Money.of(code.getMinTotal()),
                code.isWithCampaigns(),
                code.getEndsAt());
    }
}
