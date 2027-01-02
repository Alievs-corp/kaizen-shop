package az.kaizenshop.order;

import az.kaizenshop.auth.PhoneNumbers;
import az.kaizenshop.branch.BranchResponse;
import az.kaizenshop.branch.BranchService;
import az.kaizenshop.cart.CartDtos.Offers;
import az.kaizenshop.cart.CartDtos.Quote;
import az.kaizenshop.cart.CartDtos.QuoteItem;
import az.kaizenshop.cart.CartDtos.QuoteLine;
import az.kaizenshop.cart.OfferSettlement;
import az.kaizenshop.cart.QuoteService;
import az.kaizenshop.catalog.VariantStock;
import az.kaizenshop.catalog.VariantStock.StockedVariant;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import az.kaizenshop.common.PlainText;
import az.kaizenshop.config.AppProperties;
import az.kaizenshop.delivery.DeliveryDtos.DeliveryOption;
import az.kaizenshop.delivery.DeliveryService;
import az.kaizenshop.order.OrderDtos.DeliveryTarget;
import az.kaizenshop.order.OrderDtos.OrderPreview;
import az.kaizenshop.order.OrderDtos.PlaceOrder;
import az.kaizenshop.order.OrderDtos.PreviewRequest;
import az.kaizenshop.seller.CommissionService;
import az.kaizenshop.user.AddressRequest;
import az.kaizenshop.user.AddressService;
import az.kaizenshop.user.UserService;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CheckoutService {

    private final OrderRepository orders;
    private final OrderLifecycle lifecycle;
    private final QuoteService quotes;
    private final OfferSettlement settlement;
    private final VariantStock stock;
    private final DeliveryService delivery;
    private final BranchService branches;
    private final UserService users;
    private final AddressService addresses;
    private final CommissionService commission;
    private final AppProperties.Orders settings;
    private final Clock clock;

    public CheckoutService(
            OrderRepository orders,
            OrderLifecycle lifecycle,
            QuoteService quotes,
            OfferSettlement settlement,
            VariantStock stock,
            DeliveryService delivery,
            BranchService branches,
            UserService users,
            AddressService addresses,
            CommissionService commission,
            AppProperties properties,
            Clock clock) {
        this.orders = orders;
        this.lifecycle = lifecycle;
        this.quotes = quotes;
        this.settlement = settlement;
        this.stock = stock;
        this.delivery = delivery;
        this.branches = branches;
        this.users = users;
        this.addresses = addresses;
        this.commission = commission;
        this.settings = properties.orders();
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public OrderPreview preview(UUID userId, PreviewRequest request) {
        Quote quote = quotes.quote(request.cart().items(), request.cart().offers(), userId);
        Order order = new Order();
        price(order, quote);
        BigDecimal fee = request.zoneId() == null
                ? Money.zero()
                : delivery.option(request.zoneId(), order.goodsTotal()).fee();
        return new OrderPreview(quote, fee, quote.total().add(fee));
    }

    @Transactional
    public UUID place(UUID userId, PlaceOrder request) {
        users.lock(userId);
        Order earlier = orders.findByUserIdAndRequestId(userId, request.requestId()).orElse(null);
        if (earlier != null) {
            return earlier.getId();
        }
        if (orders.countByUserIdAndStatus(userId, OrderStatus.PENDING_PAYMENT) >= settings.maxUnpaid()) {
            throw ApiException.conflict("Pay for or cancel an earlier order first");
        }
        Map<UUID, Integer> wanted = request.items().stream()
                .collect(Collectors.toMap(
                        QuoteItem::variantId, QuoteItem::quantity, Integer::sum, LinkedHashMap::new));
        Map<UUID, StockedVariant> locked = stock.lockInStock(wanted.keySet()).stream()
                .collect(Collectors.toMap(StockedVariant::variantId, Function.identity()));
        Offers offers = request.offers();
        Quote quote = quotes.quote(request.items(), offers, userId);
        requireEverything(quote, wanted, locked);
        requireOffers(quote, offers);

        Order order = new Order();
        order.setNumber(orders.nextNumber());
        order.setUserId(userId);
        order.setRequestId(request.requestId());
        order.setFulfilment(request.fulfilment());
        order.setContactName(required("contactName", request.contactName()));
        order.setContactPhone(PhoneNumbers.normalize("contactPhone", request.contactPhone()));
        order.setReservedUntil(Instant.now(clock).plus(settings.reservation()));
        price(order, quote);
        address(order, request);
        order.setTotal(quote.total().add(order.getDeliveryFee()));
        if (order.getTotal().compareTo(request.expectedTotal()) != 0) {
            throw ApiException.conflict("The price has changed, check the order again");
        }
        lines(order, quote, locked);
        orders.saveAndFlush(order);
        stock.take(wanted);
        settlement.commit(userId, order.getId(), offers, quote);
        lifecycle.opened(order, userId);
        rememberContact(userId, order);
        if (order.getTotal().signum() == 0) {
            lifecycle.change(order, OrderStatus.PAID, null, null);
        }
        return order.getId();
    }

    private void rememberContact(UUID userId, Order order) {
        users.completeProfile(userId, order.getContactName(), order.getContactPhone());
        if (order.getFulfilment() == Fulfilment.DELIVERY) {
            addresses.remember(
                    userId,
                    new AddressRequest(
                            null,
                            order.getContactName(),
                            order.getContactPhone(),
                            order.getDeliveryCity(),
                            order.getDeliveryLine(),
                            order.getDeliveryNote(),
                            false));
        }
    }

    private static void requireEverything(
            Quote quote, Map<UUID, Integer> wanted, Map<UUID, StockedVariant> locked) {
        Map<UUID, Integer> offered = quote.lines().stream()
                .collect(Collectors.toMap(QuoteLine::variantId, QuoteLine::quantity));
        if (!offered.equals(wanted) || !locked.keySet().equals(wanted.keySet())) {
            throw ApiException.conflict("Some items are sold out or no longer on sale");
        }
    }

    private static void requireOffers(Quote quote, Offers offers) {
        if (quote.promo() != null && !quote.promo().applied()) {
            throw ApiException.invalid("promoCode", quote.promo().problem().name());
        }
        if (offers.bonuses() != null && quote.bonuses().used().compareTo(offers.bonuses()) != 0) {
            throw ApiException.invalid(
                    "bonuses", "Up to " + quote.bonuses().available().toPlainString() + " can be used");
        }
        if (quote.certificate() != null && quote.certificate().problem() != null) {
            throw ApiException.invalid("certificateCode", quote.certificate().problem().name());
        }
    }

    private static void price(Order order, Quote quote) {
        boolean promo = quote.promo() != null;
        order.setSubtotal(quote.subtotal());
        order.setCampaignDiscount(quote.campaignDiscount());
        order.setPromoCode(promo ? quote.promo().code() : null);
        order.setPromoDiscount(promo ? quote.promo().discount() : Money.zero());
        order.setBonusesUsed(quote.bonuses().used());
        order.setCertificateUsed(quote.certificate() == null ? Money.zero() : quote.certificate().used());
        order.setItemCount(quote.lines().stream().mapToInt(QuoteLine::quantity).sum());
    }

    private void address(Order order, PlaceOrder request) {
        if (request.fulfilment() == Fulfilment.PICKUP) {
            if (request.branchId() == null) {
                throw ApiException.invalid("branchId", "Choose a branch");
            }
            BranchResponse branch = branches.active(request.branchId())
                    .orElseThrow(() -> ApiException.invalid("branchId", "Choose another branch"));
            order.setBranchId(branch.id());
            order.setBranchName(branch.name());
            order.setBranchAddress(Stream.of(branch.city(), branch.address())
                    .filter(part -> !part.isBlank())
                    .collect(Collectors.joining(", ")));
            order.setDeliveryFee(Money.zero());
            return;
        }
        DeliveryTarget target = request.delivery();
        if (target == null) {
            throw ApiException.invalid("delivery", "Enter a delivery address");
        }
        DeliveryOption option = delivery.option(target.zoneId(), order.goodsTotal());
        order.setZoneId(option.zoneId());
        order.setZoneName(option.name());
        order.setDeliveryCity(required("delivery.city", target.city()));
        order.setDeliveryLine(required("delivery.line", target.line()));
        String note = target.note() == null ? "" : PlainText.clean(target.note());
        order.setDeliveryNote(note.isEmpty() ? null : note);
        order.setDeliveryFee(option.fee());
    }

    private static String required(String field, String raw) {
        String text = PlainText.clean(raw);
        if (text.isEmpty()) {
            throw ApiException.invalid(field, "must not be blank");
        }
        return text;
    }

    private void lines(Order order, Quote quote, Map<UUID, StockedVariant> locked) {
        List<BigDecimal> shares = PromoShares.split(quote.lines(), quote.promo());
        for (int i = 0; i < quote.lines().size(); i++) {
            QuoteLine priced = quote.lines().get(i);
            StockedVariant variant = locked.get(priced.variantId());
            OrderLine line = new OrderLine();
            line.setVariantId(priced.variantId());
            line.setProductId(priced.productId());
            if (variant.sellerId() != null) {
                line.setSellerId(variant.sellerId());
                line.setCommissionPercent(commission.percentFor(variant.sellerId(), variant.categoryPath()));
            }
            line.setSlug(priced.slug());
            line.setProductName(variant.productName());
            line.setVariantName(variant.variantName());
            line.setImageUrl(priced.imageUrl());
            line.setUnitPrice(priced.unitPrice());
            line.setQuantity(priced.quantity());
            line.setLineTotal(priced.lineTotal());
            line.setCampaignDiscount(priced.discount());
            line.setCampaignId(priced.campaignId());
            line.setPromoDiscount(shares.get(i));
            order.add(line);
        }
    }
}
