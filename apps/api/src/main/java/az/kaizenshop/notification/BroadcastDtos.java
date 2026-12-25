package az.kaizenshop.notification;

import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import az.kaizenshop.common.LocalizedText;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public final class BroadcastDtos {

    private BroadcastDtos() {
    }

    public record BroadcastRequest(
            @NotNull BroadcastChannel channel, @Valid Title title, @NotNull @Valid Text text) {
    }

    public record Title(@Size(max = 120) String az, @Size(max = 120) String ru, @Size(max = 120) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record Text(
            @NotBlank @Size(max = 1000) String az, @Size(max = 1000) String ru, @Size(max = 1000) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record Audience(long sms, long inApp, long newProducts, boolean smsAvailable) {
    }

    public record DeliveryCounts(
            long total, long pending, long sent, long skipped, long failed, long unconfirmed) {

        static DeliveryCounts from(Map<DeliveryStatus, Long> counts) {
            return new DeliveryCounts(
                    counts.values().stream().mapToLong(Long::longValue).sum(),
                    counts.getOrDefault(DeliveryStatus.PENDING, 0L) + counts.getOrDefault(DeliveryStatus.SENDING, 0L),
                    counts.getOrDefault(DeliveryStatus.SENT, 0L),
                    counts.getOrDefault(DeliveryStatus.SKIPPED, 0L),
                    counts.getOrDefault(DeliveryStatus.FAILED, 0L),
                    counts.getOrDefault(DeliveryStatus.UNCONFIRMED, 0L));
        }
    }

    public record AdminBroadcast(
            UUID id,
            BroadcastKind kind,
            BroadcastChannel channel,
            BroadcastStatus status,
            LocalizedText title,
            LocalizedText text,
            ProductRef product,
            DeliveryCounts deliveries,
            Instant createdAt,
            Instant startedAt,
            Instant finishedAt) {

        static AdminBroadcast from(Broadcast broadcast, ProductRef product, DeliveryCounts deliveries) {
            return new AdminBroadcast(
                    broadcast.getId(),
                    broadcast.getKind(),
                    broadcast.getChannel(),
                    broadcast.getStatus(),
                    broadcast.getTitle(),
                    broadcast.getText(),
                    product,
                    deliveries,
                    broadcast.getCreatedAt(),
                    broadcast.getStartedAt(),
                    broadcast.getFinishedAt());
        }
    }
}
