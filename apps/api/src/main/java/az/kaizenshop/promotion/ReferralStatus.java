package az.kaizenshop.promotion;

import java.math.BigDecimal;

public record ReferralStatus(
        String code,
        long invited,
        long rewarded,
        boolean invitedBySomeone,
        BigDecimal referrerBonus,
        BigDecimal refereeBonus) {
}
