package az.kaizenshop.seller;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import az.kaizenshop.seller.CommissionDtos.CategoryRate;
import az.kaizenshop.seller.CommissionDtos.CommissionRates;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommissionService {

    private final CommissionRulesRepository rules;
    private final SellerRepository sellers;
    private final CatalogService catalog;
    private final AuditService audit;
    private final Clock clock;

    public CommissionService(
            CommissionRulesRepository rules,
            SellerRepository sellers,
            CatalogService catalog,
            AuditService audit,
            Clock clock) {
        this.rules = rules;
        this.sellers = sellers;
        this.catalog = catalog;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public CommissionRates rates() {
        return CommissionRates.from(current());
    }

    @Transactional(readOnly = true)
    public BigDecimal percentFor(UUID sellerId, List<UUID> categoryPath) {
        BigDecimal own = sellers.findById(sellerId).map(Seller::getCommissionPercent).orElse(null);
        if (own != null) {
            return Money.of(own);
        }
        CommissionRules current = current();
        return Money.of(categoryPath.stream()
                .map(current.getCategories()::get)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(current.getDefaultPercent()));
    }

    @Transactional
    public CommissionRates update(CommissionRates request) {
        Map<UUID, BigDecimal> categories = new HashMap<>();
        for (int index = 0; index < request.categories().size(); index++) {
            CategoryRate rate = request.categories().get(index);
            String field = "categories[" + index + "].categoryId";
            if (!catalog.categoryExists(rate.categoryId())) {
                throw ApiException.invalid(field, "Category not found");
            }
            if (categories.put(rate.categoryId(), Money.of(rate.percent())) != null) {
                throw ApiException.invalid(field, "The same category is listed twice");
            }
        }
        rules.insertIfAbsent(CommissionRules.ID, Instant.now(clock));
        CommissionRules current =
                rules.lockById(CommissionRules.ID).orElseThrow(() -> ApiException.conflict("Conflicting update"));
        CommissionRates before = CommissionRates.from(current);
        current.setDefaultPercent(Money.of(request.defaultPercent()));
        current.getCategories().clear();
        current.getCategories().putAll(categories);
        rules.flush();
        CommissionRates after = CommissionRates.from(current);
        audit.record("COMMISSION_UPDATE", "CommissionRules", CommissionRules.ID, before, after);
        return after;
    }

    private CommissionRules current() {
        return rules.findById(CommissionRules.ID).orElseGet(CommissionRules::new);
    }
}
