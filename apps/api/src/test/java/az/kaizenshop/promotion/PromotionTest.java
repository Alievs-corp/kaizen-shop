package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.support.CustomerTest;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

abstract class PromotionTest extends CustomerTest {

    protected static final String CAMPAIGNS = "/admin/campaigns";
    protected static final String CODES = "/admin/promo-codes";
    protected static final String CERTIFICATES = "/admin/certificates";

    protected static Map<String, Object> campaign(String percent, String scope, UUID... targets) {
        Map<String, Object> campaign = new HashMap<>();
        campaign.put("name", text("Sale " + percent));
        campaign.put("discountType", "PERCENT");
        campaign.put("discountValue", percent);
        campaign.put("scope", scope);
        campaign.put("targetIds", List.of(targets));
        campaign.put("startsAt", in(-1).toString());
        campaign.put("endsAt", in(1).toString());
        campaign.put("active", true);
        return campaign;
    }

    protected static Map<String, Object> code(String code, String type, String value) {
        Map<String, Object> request = new HashMap<>();
        request.put("code", code);
        request.put("discountType", type);
        request.put("discountValue", value);
        request.put("minTotal", "0");
        request.put("withCampaigns", true);
        request.put("startsAt", in(-1).toString());
        request.put("active", true);
        return request;
    }

    protected static Map<String, Object> with(Map<String, Object> request, String key, Object value) {
        Map<String, Object> changed = new HashMap<>(request);
        changed.put(key, value);
        return changed;
    }

    protected String certificate(String amount) throws Exception {
        return create(CERTIFICATES, Map.of("requestId", UUID.randomUUID(), "amount", amount))
                .get("code")
                .asString();
    }

    protected static int statusOf(Runnable action) {
        try {
            action.run();
            return 200;
        } catch (ApiException e) {
            return e.getStatus().value();
        }
    }
}
