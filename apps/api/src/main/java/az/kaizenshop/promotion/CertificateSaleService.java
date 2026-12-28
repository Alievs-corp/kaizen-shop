package az.kaizenshop.promotion;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import az.kaizenshop.promotion.CertificateSaleDtos.CertificateOffer;
import az.kaizenshop.promotion.CertificateSaleDtos.SaleSettings;
import az.kaizenshop.promotion.CertificateSaleDtos.SaleTerms;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CertificateSaleService {

    private static final ZoneId SHOP = ZoneId.of("Asia/Baku");

    private final CertificateSaleRulesRepository rules;
    private final CertificateVault vault;
    private final AuditService audit;
    private final Clock clock;

    public CertificateSaleService(
            CertificateSaleRulesRepository rules, CertificateVault vault, AuditService audit, Clock clock) {
        this.rules = rules;
        this.vault = vault;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public CertificateOffer offer() {
        SaleTerms terms = SaleTerms.from(current());
        return new CertificateOffer(
                vault.available() ? terms.amounts() : List.of(),
                terms.validMonths(),
                expiry(Instant.now(clock), terms.validMonths()));
    }

    @Transactional(readOnly = true)
    public SaleSettings settings() {
        return settingsOf(SaleTerms.from(current()));
    }

    @Transactional
    public SaleSettings update(SaleTerms request) {
        Set<BigDecimal> amounts = new LinkedHashSet<>();
        for (int index = 0; index < request.amounts().size(); index++) {
            if (!amounts.add(Money.of(request.amounts().get(index)))) {
                throw ApiException.invalid("amounts[" + index + "]", "The same amount is listed twice");
            }
        }
        rules.insertIfAbsent(CertificateSaleRules.ID, Instant.now(clock));
        CertificateSaleRules current = rules.lockById(CertificateSaleRules.ID)
                .orElseThrow(() -> ApiException.conflict("Conflicting update"));
        SaleTerms before = SaleTerms.from(current);
        current.setValidMonths(request.validMonths());
        current.getAmounts().retainAll(amounts);
        current.getAmounts().addAll(amounts);
        rules.flush();
        SaleTerms after = SaleTerms.from(current);
        audit.record("CERTIFICATE_SALE_UPDATE", "CertificateSaleRules", CertificateSaleRules.ID, before, after);
        return settingsOf(after);
    }

    boolean offers(BigDecimal amount, Integer validMonths) {
        CertificateOffer offer = offer();
        return Objects.equals(offer.validMonths(), validMonths) && offer.amounts().contains(Money.of(amount));
    }

    static Instant expiry(Instant from, Integer months) {
        return months == null ? null : from.atZone(SHOP).plusMonths(months).toInstant();
    }

    private SaleSettings settingsOf(SaleTerms terms) {
        return new SaleSettings(terms.amounts(), terms.validMonths(), vault.available());
    }

    private CertificateSaleRules current() {
        return rules.findById(CertificateSaleRules.ID).orElseGet(CertificateSaleRules::new);
    }
}
