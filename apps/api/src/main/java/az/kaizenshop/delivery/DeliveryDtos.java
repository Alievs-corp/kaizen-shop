package az.kaizenshop.delivery;

import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class DeliveryDtos {

    private DeliveryDtos() {
    }

    public record DeliveryZoneOption(UUID id, String name, BigDecimal fee, BigDecimal freeFrom) {

        static DeliveryZoneOption from(DeliveryZone zone) {
            return new DeliveryZoneOption(
                    zone.getId(), zone.getName().current(), Money.of(zone.getFee()), Money.nullable(zone.getFreeFrom()));
        }
    }

    public record DeliveryOption(UUID zoneId, LocalizedText name, BigDecimal fee) {
    }

    public record ZoneName(
            @NotBlank @Size(max = 120) String az, @Size(max = 120) String ru, @Size(max = 120) String en) {
    }

    public record DeliveryZoneRequest(
            @NotNull @Valid ZoneName name,
            @NotNull @DecimalMin("0") @Digits(integer = 6, fraction = 2) BigDecimal fee,
            @DecimalMin("0") @Digits(integer = 8, fraction = 2) BigDecimal freeFrom,
            Integer sortOrder,
            @NotNull Boolean active) {
    }

    public record AdminDeliveryZone(
            UUID id,
            LocalizedText name,
            BigDecimal fee,
            BigDecimal freeFrom,
            int sortOrder,
            boolean active,
            Instant updatedAt) {

        static AdminDeliveryZone from(DeliveryZone zone) {
            return new AdminDeliveryZone(
                    zone.getId(),
                    zone.getName(),
                    Money.of(zone.getFee()),
                    Money.nullable(zone.getFreeFrom()),
                    zone.getSortOrder(),
                    zone.isActive(),
                    zone.getUpdatedAt());
        }
    }
}
