package az.kaizenshop.seller;

import az.kaizenshop.common.Money;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class CommissionDtos {

    private CommissionDtos() {
    }

    public record CategoryRate(
            @NotNull UUID categoryId,
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal percent) {
    }

    public record CommissionRates(
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal defaultPercent,
            @NotNull @Size(max = 500) List<@NotNull @Valid CategoryRate> categories) {

        static CommissionRates from(CommissionRules rules) {
            return new CommissionRates(
                    Money.of(rules.getDefaultPercent()),
                    rules.getCategories().entrySet().stream()
                            .sorted(Map.Entry.comparingByKey())
                            .map(rate -> new CategoryRate(rate.getKey(), Money.of(rate.getValue())))
                            .toList());
        }
    }
}
