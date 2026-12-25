package az.kaizenshop.support;

import az.kaizenshop.branch.BranchService;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.PlainText;
import az.kaizenshop.common.RateLimiter;
import az.kaizenshop.settings.SettingsResponse;
import az.kaizenshop.settings.SettingsService;
import az.kaizenshop.support.AssistantDtos.AssistantAnswer;
import az.kaizenshop.support.AssistantDtos.AssistantProduct;
import az.kaizenshop.support.AssistantProvider.FaqCandidate;
import az.kaizenshop.support.FaqDtos.FaqResponse;
import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AssistantService {

    static final int MAX_QUESTIONS = 30;
    private static final Duration WINDOW = Duration.ofMinutes(10);
    private static final int MAX_PRODUCTS = 4;

    private final AssistantProvider provider;
    private final FaqRepository faq;
    private final CatalogService catalog;
    private final BranchService branches;
    private final SettingsService settings;
    private final RateLimiter rateLimiter;

    public AssistantService(
            AssistantProvider provider,
            FaqRepository faq,
            CatalogService catalog,
            BranchService branches,
            SettingsService settings,
            RateLimiter rateLimiter) {
        this.provider = provider;
        this.faq = faq;
        this.catalog = catalog;
        this.branches = branches;
        this.settings = settings;
        this.rateLimiter = rateLimiter;
    }

    @Transactional(readOnly = true)
    public AssistantAnswer answer(String visitor, String question) {
        rateLimiter.check("assistant:" + visitor, MAX_QUESTIONS, WINDOW);
        List<FaqEntry> entries = faq.findByActiveTrueOrderBySortOrderAscCreatedAtAsc();
        List<FaqCandidate> candidates = entries.stream()
                .map(entry -> new FaqCandidate(entry.getId(), entry.getQuestion(), entry.getKeywords()))
                .toList();
        return provider.choose(PlainText.clean(question), candidates).stream()
                .map(choice -> factsFor(choice, entries))
                .flatMap(Optional::stream)
                .findFirst()
                .orElseGet(AssistantAnswer::unknown);
    }

    private Optional<AssistantAnswer> factsFor(AssistantChoice choice, List<FaqEntry> entries) {
        return switch (choice.topic()) {
            case FAQ -> entries.stream()
                    .filter(entry -> entry.getId().equals(choice.faqId()))
                    .findFirst()
                    .map(entry -> AssistantAnswer.of(FaqResponse.from(entry)));
            case PRODUCTS -> products(choice.productWords());
            case BRANCHES -> Optional.of(branches.active())
                    .filter(found -> !found.isEmpty())
                    .map(AssistantAnswer::ofBranches);
            case CONTACTS -> Optional.of(settings.current())
                    .filter(AssistantService::hasContacts)
                    .map(AssistantAnswer::of);
            case UNKNOWN -> Optional.empty();
        };
    }

    private Optional<AssistantAnswer> products(List<String> words) {
        List<AssistantProduct> found = catalog.named(words, MAX_PRODUCTS).stream()
                .map(AssistantProduct::from)
                .toList();
        return found.isEmpty() ? Optional.empty() : Optional.of(AssistantAnswer.ofProducts(found));
    }

    private static boolean hasContacts(SettingsResponse contacts) {
        return Stream.of(
                        contacts.phone(),
                        contacts.email(),
                        contacts.address(),
                        contacts.instagramUrl(),
                        contacts.tiktokUrl(),
                        contacts.youtubeUrl(),
                        contacts.telegramUrl(),
                        contacts.whatsappUrl())
                .anyMatch(value -> value != null && !value.isBlank());
    }
}
