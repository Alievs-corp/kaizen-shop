package az.kaizenshop.cart;

import az.kaizenshop.cart.CartDtos.Offers;
import az.kaizenshop.cart.CartDtos.Quote;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.loyalty.LoyaltyService;
import az.kaizenshop.loyalty.PurchaseRefund;
import az.kaizenshop.promotion.GiftCertificateService;
import az.kaizenshop.promotion.PromoCodeService;
import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OfferSettlement {

    private final PromoCodeService promoCodes;
    private final GiftCertificateService certificates;
    private final LoyaltyService loyalty;

    public OfferSettlement(
            PromoCodeService promoCodes, GiftCertificateService certificates, LoyaltyService loyalty) {
        this.promoCodes = promoCodes;
        this.certificates = certificates;
        this.loyalty = loyalty;
    }

    @Transactional
    public void commit(UUID userId, UUID orderId, Offers offers, Quote quote) {
        if (quote.promoDiscount().signum() > 0) {
            promoCodes.redeem(userId, orderId, offers.promoCode(), quote.promoBasis(), quote.promoDiscount());
        }
        if (quote.bonusesUsed().signum() > 0) {
            loyalty.spend(userId, orderId, quote.bonusesUsed(), quote.discountedTotal());
        }
        if (quote.certificateUsed().signum() > 0) {
            certificates.redeem(userId, orderId, offers.certificateCode(), quote.certificateUsed());
        }
    }

    @Transactional
    public OfferRefund refund(UUID orderId, UUID refundId, BigDecimal value) {
        PurchaseRefund refund = loyalty.purchaseRefunded(orderId, refundId, value);
        BigDecimal certificate = refund.repeated()
                ? certificates.refunded(refundId)
                : certificates.refund(orderId, refundId, refund.refundedTotal(), refund.paidTotal());
        return new OfferRefund(refund.bonuses(), certificate, refund.paid().subtract(certificate));
    }

    @Transactional
    public void release(UUID orderId) {
        if (loyalty.isCompleted(orderId)) {
            throw ApiException.conflict("A completed purchase has to be refunded");
        }
        promoCodes.release(orderId);
        loyalty.returnSpent(orderId);
        certificates.release(orderId);
    }
}
