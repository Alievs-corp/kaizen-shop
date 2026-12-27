package az.kaizenshop.cart;

import az.kaizenshop.cart.CartDtos.Offers;
import az.kaizenshop.cart.CartDtos.Quote;
import az.kaizenshop.cart.CartDtos.QuoteBonuses;
import az.kaizenshop.cart.CartDtos.QuoteItem;
import az.kaizenshop.cart.CartDtos.QuoteLine;
import az.kaizenshop.catalog.CatalogDtos.PurchasableVariant;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.catalog.StockStatus;
import az.kaizenshop.common.Money;
import az.kaizenshop.loyalty.LoyaltyService;
import az.kaizenshop.promotion.CampaignDiscount;
import az.kaizenshop.promotion.CampaignService;
import az.kaizenshop.promotion.CertificateOutcome;
import az.kaizenshop.promotion.GiftCertificateService;
import az.kaizenshop.promotion.PricedItem;
import az.kaizenshop.promotion.PromoCodeService;
import az.kaizenshop.promotion.PromoOutcome;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class QuoteService {

    private final CatalogService catalog;
    private final CampaignService campaigns;
    private final PromoCodeService promoCodes;
    private final GiftCertificateService certificates;
    private final LoyaltyService loyalty;

    public QuoteService(
            CatalogService catalog,
            CampaignService campaigns,
            PromoCodeService promoCodes,
            GiftCertificateService certificates,
            LoyaltyService loyalty) {
        this.catalog = catalog;
        this.campaigns = campaigns;
        this.promoCodes = promoCodes;
        this.certificates = certificates;
        this.loyalty = loyalty;
    }

    @Transactional(readOnly = true)
    public Quote quote(List<QuoteItem> items, Offers offers, UUID userId) {
        List<QuoteLine> lines = lines(items);
        BigDecimal subtotal = sum(lines, QuoteLine::lineTotal);
        BigDecimal campaignDiscount = sum(lines, QuoteLine::discount);
        Quote plain = new Quote(
                lines, subtotal, campaignDiscount, null, null, null, subtotal, Money.zero(), Money.CURRENCY);

        PromoOutcome promo = offers.promoCode() == null
                ? null
                : promoCodes.check(offers.promoCode(), userId, plain.promoBasis());
        BigDecimal discounted = subtotal.subtract(campaignDiscount)
                .subtract(promo == null ? Money.zero() : promo.discount());
        QuoteBonuses bonuses = userId == null ? null : bonuses(userId, offers.bonuses(), discounted);
        BigDecimal due = discounted.subtract(bonuses == null ? Money.zero() : bonuses.used());
        CertificateOutcome certificate =
                offers.certificateCode() == null ? null : certificates.check(offers.certificateCode(), due);
        return new Quote(
                lines,
                subtotal,
                campaignDiscount,
                promo,
                bonuses,
                certificate,
                due.subtract(certificate == null ? Money.zero() : certificate.used()),
                loyalty.earnable(userId, due),
                Money.CURRENCY);
    }

    private QuoteBonuses bonuses(UUID userId, BigDecimal wanted, BigDecimal discounted) {
        BigDecimal available = loyalty.spendable(userId, discounted);
        BigDecimal used = wanted == null ? Money.zero() : Money.of(wanted).min(available);
        return new QuoteBonuses(loyalty.standing(userId).balance(), available, used);
    }

    private List<QuoteLine> lines(List<QuoteItem> items) {
        Map<UUID, Integer> requested = new LinkedHashMap<>();
        items.forEach(item -> requested.merge(item.variantId(), item.quantity(), Integer::sum));
        Map<UUID, PurchasableVariant> available = catalog.purchasableVariants(requested.keySet()).stream()
                .collect(Collectors.toMap(PurchasableVariant::variantId, Function.identity()));
        Map<UUID, Integer> quantities = new LinkedHashMap<>();
        requested.forEach((variantId, quantity) -> {
            PurchasableVariant variant = available.get(variantId);
            if (variant != null) {
                quantities.put(variantId, Math.min(quantity, Math.max(variant.stock(), 0)));
            }
        });
        Map<UUID, CampaignDiscount> discounts = campaigns.discountsFor(quantities.entrySet().stream()
                .map(entry -> priced(available.get(entry.getKey()), entry.getValue()))
                .toList());
        return quantities.entrySet().stream()
                .map(entry -> line(
                        available.get(entry.getKey()), entry.getValue(), discounts.get(entry.getKey())))
                .toList();
    }

    private static PricedItem priced(PurchasableVariant variant, int quantity) {
        return new PricedItem(
                variant.variantId(),
                variant.productId(),
                variant.categoryIds(),
                variant.franchiseId(),
                variant.unitPrice(),
                quantity);
    }

    private static QuoteLine line(PurchasableVariant variant, int quantity, CampaignDiscount discount) {
        int stock = Math.max(variant.stock(), 0);
        return new QuoteLine(
                variant.variantId(),
                variant.productId(),
                variant.slug(),
                variant.name(),
                variant.variantName(),
                variant.imageUrl(),
                variant.unitPrice(),
                quantity,
                Money.times(variant.unitPrice(), quantity),
                discount == null ? Money.zero() : discount.amount(),
                discount == null ? null : discount.name(),
                discount == null ? null : discount.campaignId(),
                stock,
                StockStatus.of(stock));
    }

    private static BigDecimal sum(List<QuoteLine> lines, Function<QuoteLine, BigDecimal> amount) {
        return lines.stream().map(amount).reduce(Money.zero(), BigDecimal::add);
    }
}
