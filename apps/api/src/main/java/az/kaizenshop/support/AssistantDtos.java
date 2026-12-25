package az.kaizenshop.support;

import az.kaizenshop.branch.BranchResponse;
import az.kaizenshop.catalog.CatalogDtos.ProductDetail;
import az.kaizenshop.catalog.StockStatus;
import az.kaizenshop.settings.SettingsResponse;
import az.kaizenshop.support.FaqDtos.FaqResponse;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public final class AssistantDtos {

    private AssistantDtos() {
    }

    public record AssistantQuestion(@NotBlank @Size(max = 500) String question) {
    }

    public record AssistantOffer(String name, BigDecimal price, StockStatus stockStatus) {
    }

    public record AssistantProduct(
            UUID id,
            String slug,
            String name,
            String imageUrl,
            BigDecimal price,
            StockStatus stockStatus,
            List<AssistantOffer> variants) {

        static AssistantProduct from(ProductDetail product) {
            return new AssistantProduct(
                    product.id(),
                    product.slug(),
                    product.name(),
                    product.imageUrl(),
                    product.price(),
                    product.stockStatus(),
                    product.variants().stream()
                            .map(variant -> new AssistantOffer(variant.name(), variant.price(), variant.stockStatus()))
                            .toList());
        }
    }

    public record AssistantAnswer(
            AssistantTopic topic,
            FaqResponse faq,
            List<AssistantProduct> products,
            List<BranchResponse> branches,
            SettingsResponse contacts,
            boolean handover) {

        static AssistantAnswer unknown() {
            return new AssistantAnswer(AssistantTopic.UNKNOWN, null, List.of(), List.of(), null, true);
        }

        static AssistantAnswer of(FaqResponse faq) {
            return new AssistantAnswer(AssistantTopic.FAQ, faq, List.of(), List.of(), null, false);
        }

        static AssistantAnswer ofProducts(List<AssistantProduct> products) {
            return new AssistantAnswer(AssistantTopic.PRODUCTS, null, products, List.of(), null, false);
        }

        static AssistantAnswer ofBranches(List<BranchResponse> branches) {
            return new AssistantAnswer(AssistantTopic.BRANCHES, null, List.of(), branches, null, false);
        }

        static AssistantAnswer of(SettingsResponse contacts) {
            return new AssistantAnswer(AssistantTopic.CONTACTS, null, List.of(), List.of(), contacts, false);
        }
    }
}
