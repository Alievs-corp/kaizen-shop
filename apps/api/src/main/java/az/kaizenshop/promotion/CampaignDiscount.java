package az.kaizenshop.promotion;

import java.math.BigDecimal;
import java.util.UUID;

public record CampaignDiscount(UUID campaignId, String name, BigDecimal amount) {
}
