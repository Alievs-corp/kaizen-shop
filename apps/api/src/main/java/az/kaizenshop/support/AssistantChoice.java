package az.kaizenshop.support;

import java.util.List;
import java.util.UUID;

public record AssistantChoice(AssistantTopic topic, UUID faqId, List<String> productWords) {

    public static AssistantChoice faq(UUID faqId) {
        return new AssistantChoice(AssistantTopic.FAQ, faqId, List.of());
    }

    public static AssistantChoice products(List<String> words) {
        return new AssistantChoice(AssistantTopic.PRODUCTS, null, List.copyOf(words));
    }

    public static AssistantChoice branches() {
        return new AssistantChoice(AssistantTopic.BRANCHES, null, List.of());
    }

    public static AssistantChoice contacts() {
        return new AssistantChoice(AssistantTopic.CONTACTS, null, List.of());
    }
}
