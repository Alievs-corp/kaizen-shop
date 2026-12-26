package az.kaizenshop.activity;

import az.kaizenshop.common.Money;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class QuestDtos {

    private QuestDtos() {
    }

    public record QuestCard(
            UUID id,
            String slug,
            String title,
            BigDecimal reward,
            String accent,
            String imageUrl,
            Instant opensAt,
            Instant closesAt,
            Integer maxWinners,
            Integer remaining,
            QuestPhase phase) {

        static QuestCard from(Quest quest, Instant now) {
            return new QuestCard(
                    quest.getId(),
                    quest.getSlug(),
                    quest.getTitle().current(),
                    Money.of(quest.getReward()),
                    quest.getAccent(),
                    quest.getImageUrl(),
                    quest.getOpensAt(),
                    quest.getClosesAt(),
                    quest.getMaxWinners(),
                    quest.getMaxWinners() == null ? null : quest.getMaxWinners() - quest.getApprovedCount(),
                    quest.phaseAt(now));
        }
    }

    public record QuestDetail(QuestCard quest, String description) {
    }

    public record SubmissionRequest(@NotBlank @Size(max = 1000) String answer) {
    }

    public record SubmissionView(
            SubmissionStatus status, String answer, BigDecimal reward, String reason, Instant submittedAt) {

        static SubmissionView from(QuestSubmission submission) {
            return new SubmissionView(
                    submission.getStatus(),
                    submission.getAnswer(),
                    Money.of(submission.getReward()),
                    submission.getReason(),
                    submission.getSubmittedAt());
        }

        static SubmissionView none() {
            return new SubmissionView(null, null, null, null, null);
        }
    }

    public record OwnSubmission(UUID id, QuestCard quest, boolean available, SubmissionView submission) {
    }
}
