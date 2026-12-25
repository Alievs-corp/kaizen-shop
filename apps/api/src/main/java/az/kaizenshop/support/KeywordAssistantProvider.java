package az.kaizenshop.support;

import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.support.AssistantProvider.FaqCandidate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

@Component
public class KeywordAssistantProvider implements AssistantProvider {

    private static final int MAX_WORDS = 8;
    private static final int MIN_STEM = 4;
    private static final double FAQ_MATCH = 0.6;
    private static final Set<String> FILLER = words("""
            salam sagol var varmi varmidir yox yoxdur ne nece necedir neceye neceyedir neceyedi qeder hansi hansidir
            bu o ve ile ucun mi mu men mene menim siz sizde sizin size bizim de da ki olar olarmi bilerem isteyirem
            isteyirdim lazimdir xahis edirem zehmet olmasa manat azn deyin haqqinda melumat almaq alim is nedir kim
            привет здравствуйте добрый день есть ли у вас в на и а с к сколько какая какие какой какова это мне я хочу
            нужен нужна нужно можно для по за мы вы что как пожалуйста купить скажите подскажите о об про ваш ваша ваши
            hi hello is are do does did you have has the a an of in on for to and or i me my we what which how much many
            any it its this that there please can could want need buy get show tell about with your
            """);
    private static final List<String> OFFER = List.copyOf(words("""
            qiymet stok satis movcud mehsul цен стои налич товар price cost stock availab
            """));
    private static final List<String> PLACE = List.copyOf(words("""
            filial harada haradan unvan филиал адрес где branch address where
            """));
    private static final List<String> HOURS = List.copyOf(words("""
            saat acil acig bagl работа открыт закры часы open clos hour
            """));
    private static final List<String> CONTACT = List.copyOf(words("""
            telefon nomre elaqe zeng email mail poct instagram tiktok youtube telegram whatsapp
            телефон номер связ контакт почт звон phone number contact call
            """));
    private static final List<String> ENDINGS = words("""
            larin lerin lari leri lar ler nin nun dan den ini unu iniz si su ni nu in un da de ya ye im um i u a e
            ами ями ого его ов ев ах ях ой ая ые ие ую ый ий а я о е и ы у ю ь es s
            """).stream()
            .sorted(Comparator.comparingInt(String::length).reversed().thenComparing(Comparator.naturalOrder()))
            .toList();

    @Override
    public List<AssistantChoice> choose(String question, List<FaqCandidate> faq) {
        List<String> words = meaningful(question);
        if (words.isEmpty()) {
            return List.of();
        }
        List<AssistantChoice> choices = new ArrayList<>(productChoices(words));
        bestFaq(words, faq).map(AssistantChoice::faq).ifPresent(choices::add);
        if (hits(words, PLACE) > 0 || mostlyAbout(words, HOURS)) {
            choices.add(AssistantChoice.branches());
        }
        if (mostlyAbout(words, CONTACT)) {
            choices.add(AssistantChoice.contacts());
        }
        return choices;
    }

    private static List<AssistantChoice> productChoices(List<String> words) {
        if (words.size() > MAX_WORDS) {
            return List.of();
        }
        List<String> once = words.stream().map(KeywordAssistantProvider::shorten).toList();
        List<String> twice = once.stream().map(KeywordAssistantProvider::shorten).toList();
        return Stream.of(words, once, twice).distinct().map(AssistantChoice::products).toList();
    }

    private static Optional<UUID> bestFaq(List<String> words, List<FaqCandidate> faq) {
        UUID best = null;
        double bestScore = 0;
        for (FaqCandidate candidate : faq) {
            List<String> known = new ArrayList<>(meaningful(candidate.keywords()));
            for (String language : LocalizedText.LANGUAGES) {
                known.addAll(meaningful(candidate.question().resolve(language)));
            }
            long matched = words.stream()
                    .filter(word -> known.stream().anyMatch(other -> alike(word, other)))
                    .count();
            double score = (double) matched / words.size();
            if (score >= FAQ_MATCH && score > bestScore) {
                best = candidate.id();
                bestScore = score;
            }
        }
        return Optional.ofNullable(best);
    }

    private static List<String> meaningful(String text) {
        return Arrays.stream(SearchText.fold(text).split(" "))
                .filter(word -> !word.isEmpty() && !FILLER.contains(word) && !startsWithAny(word, OFFER))
                .distinct()
                .toList();
    }

    private static boolean alike(String left, String right) {
        if (left.equals(right)) {
            return true;
        }
        int shorter = Math.min(left.length(), right.length());
        int shared = 0;
        while (shared < shorter && left.charAt(shared) == right.charAt(shared)) {
            shared++;
        }
        boolean contained = shorter >= MIN_STEM && shared == shorter;
        return contained || shared > MIN_STEM && shared * 2 >= Math.max(left.length(), right.length());
    }

    private static String shorten(String word) {
        return ENDINGS.stream()
                .filter(ending -> word.endsWith(ending) && word.length() - ending.length() >= MIN_STEM)
                .findFirst()
                .map(ending -> word.substring(0, word.length() - ending.length()))
                .orElse(word);
    }

    private static boolean mostlyAbout(List<String> words, List<String> subject) {
        return hits(words, subject) * 2 > words.size();
    }

    private static long hits(List<String> words, List<String> subject) {
        return words.stream().filter(word -> startsWithAny(word, subject)).count();
    }

    private static boolean startsWithAny(String word, List<String> beginnings) {
        return beginnings.stream().anyMatch(word::startsWith);
    }

    private static Set<String> words(String text) {
        return Set.copyOf(new HashSet<>(Arrays.asList(SearchText.fold(text).split(" "))));
    }
}
