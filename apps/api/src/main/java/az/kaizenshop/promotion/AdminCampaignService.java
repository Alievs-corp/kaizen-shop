package az.kaizenshop.promotion;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import az.kaizenshop.promotion.AdminPromotionDtos.AdminCampaign;
import az.kaizenshop.promotion.AdminPromotionDtos.CampaignRequest;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminCampaignService {

    private static final String ENTITY = "Campaign";

    private final CampaignRepository campaigns;
    private final CatalogService catalog;
    private final AuditService audit;

    public AdminCampaignService(CampaignRepository campaigns, CatalogService catalog, AuditService audit) {
        this.campaigns = campaigns;
        this.catalog = catalog;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminCampaign> list() {
        return campaigns.findAllByOrderByStartsAtDescIdAsc().stream()
                .map(AdminCampaign::from)
                .toList();
    }

    @Transactional
    public AdminCampaign create(CampaignRequest request) {
        Campaign campaign = new Campaign();
        apply(campaign, request);
        AdminCampaign after = AdminCampaign.from(campaigns.saveAndFlush(campaign));
        audit.record("CAMPAIGN_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminCampaign update(UUID id, CampaignRequest request) {
        Campaign campaign = lock(id);
        AdminCampaign before = AdminCampaign.from(campaign);
        apply(campaign, request);
        campaigns.flush();
        AdminCampaign after = AdminCampaign.from(campaign);
        audit.record("CAMPAIGN_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        Campaign campaign = lock(id);
        AdminCampaign before = AdminCampaign.from(campaign);
        campaigns.delete(campaign);
        campaigns.flush();
        audit.record("CAMPAIGN_DELETE", ENTITY, id, before, null);
    }

    private void apply(Campaign campaign, CampaignRequest request) {
        Discounts.validate(request.discountType(), request.discountValue());
        Discounts.validatePeriod(request.startsAt(), request.endsAt());
        Set<UUID> targets = request.scope() == CampaignScope.ALL ? Set.of() : request.targetIds();
        if (request.scope() != CampaignScope.ALL && targets.isEmpty()) {
            throw ApiException.invalid("targetIds", "Choose what the campaign covers");
        }
        if (!exist(request.scope(), targets)) {
            throw ApiException.invalid("targetIds", "Item not found");
        }
        campaign.setName(request.name().toText());
        campaign.setDiscountType(request.discountType());
        campaign.setDiscountValue(Money.of(request.discountValue()));
        campaign.setScope(request.scope());
        campaign.getTargets().clear();
        campaign.getTargets().addAll(targets);
        campaign.setStartsAt(request.startsAt());
        campaign.setEndsAt(request.endsAt());
        campaign.setActive(request.active());
    }

    private boolean exist(CampaignScope scope, Set<UUID> targets) {
        return switch (scope) {
            case ALL -> true;
            case CATEGORY -> targets.stream().allMatch(catalog::categoryExists);
            case FRANCHISE -> targets.stream().allMatch(catalog::franchiseExists);
            case PRODUCT -> catalog.productRefs(targets).size() == targets.size();
        };
    }

    private Campaign lock(UUID id) {
        return campaigns.lockById(id).orElseThrow(() -> ApiException.notFound("Campaign not found"));
    }
}
