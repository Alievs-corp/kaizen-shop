package az.kaizenshop.activity.admin;

import static org.assertj.core.api.Assertions.assertThat;

import java.security.SecureRandom;
import java.util.List;
import java.util.UUID;
import java.util.stream.LongStream;
import org.junit.jupiter.api.Test;

class DrawMathTest {

    private static final List<UUID> ENTRIES =
            LongStream.rangeClosed(1, 20).mapToObj(value -> new UUID(0, value)).toList();

    @Test
    void theSameSeedAndEntriesAlwaysGiveTheSameWinners() {
        List<UUID> winners = DrawMath.winners("seed", ENTRIES, 3);

        assertThat(winners).hasSize(3).doesNotHaveDuplicates().isSubsetOf(ENTRIES);
        assertThat(DrawMath.winners("seed", ENTRIES.reversed(), 3)).isEqualTo(winners);
        assertThat(DrawMath.winners("another seed", ENTRIES, 3)).isNotEqualTo(winners);
    }

    @Test
    void everyEntryWinsWhenThereAreFewerEntriesThanPrizes() {
        assertThat(DrawMath.winners("seed", ENTRIES, 50)).containsExactlyInAnyOrderElementsOf(ENTRIES);
    }

    @Test
    void theDigestDependsOnTheEntriesAndNotOnTheirOrder() {
        assertThat(DrawMath.digest(ENTRIES.reversed())).isEqualTo(DrawMath.digest(ENTRIES));
        assertThat(DrawMath.digest(ENTRIES.subList(0, 19))).isNotEqualTo(DrawMath.digest(ENTRIES));
    }

    @Test
    void seedsAreLongAndDifferent() {
        SecureRandom random = new SecureRandom();

        assertThat(DrawMath.newSeed(random)).hasSize(64).isNotEqualTo(DrawMath.newSeed(random));
    }
}
