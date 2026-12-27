package az.kaizenshop.promotion;

import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CampaignService {

    private static final Comparator<CampaignDiscount> SMALLEST = Comparator.comparing(CampaignDiscount::amount);

    private final CampaignRepository campaigns;
    private final Clock clock;

    public CampaignService(CampaignRepository campaigns, Clock clock) {
        this.campaigns = campaigns;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Map<UUID, CampaignDiscount> discountsFor(List<PricedItem> items) {
        List<Campaign> running = campaigns.findRunning(Instant.now(clock));
        Map<UUID, CampaignDiscount> discounts = new HashMap<>();
        for (PricedItem item : items) {
            running.stream()
                    .filter(campaign -> campaign.covers(item))
                    .map(campaign -> discount(campaign, item))
                    .filter(discount -> discount.amount().signum() > 0)
                    .max(SMALLEST)
                    .ifPresent(best -> discounts.put(item.variantId(), best));
        }
        return discounts;
    }

    @Transactional(readOnly = true)
    public Map<UUID, String> names(Collection<UUID> ids) {
        return ids.isEmpty()
                ? Map.of()
                : campaigns.findAllById(ids).stream()
                        .collect(Collectors.toMap(Campaign::getId, campaign -> campaign.getName().current()));
    }

    private static CampaignDiscount discount(Campaign campaign, PricedItem item) {
        BigDecimal perUnit =
                Discounts.of(campaign.getDiscountType(), campaign.getDiscountValue(), item.unitPrice());
        return new CampaignDiscount(
                campaign.getId(), campaign.getName().current(), Money.times(perUnit, item.quantity()));
    }
}
