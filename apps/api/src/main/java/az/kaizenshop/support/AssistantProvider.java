package az.kaizenshop.support;

import az.kaizenshop.common.LocalizedText;
import java.util.List;
import java.util.UUID;

public interface AssistantProvider {

    List<AssistantChoice> choose(String question, List<FaqCandidate> faq);

    record FaqCandidate(UUID id, LocalizedText question, String keywords) {
    }
}
