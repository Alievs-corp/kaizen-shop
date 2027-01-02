package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.Quest;
import az.kaizenshop.activity.QuestSubmission;
import az.kaizenshop.activity.SubmissionStatus;
import az.kaizenshop.catalog.Accents;
import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import az.kaizenshop.user.UserContact;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class AdminQuestDtos {

    private AdminQuestDtos() {
    }

    public record AdminQuestRequest(
            @Size(max = 160) String slug,
            @NotNull @Valid ActivityTexts.Title title,
            @NotNull @Valid ActivityTexts.LongText description,
            @NotNull @Pattern(regexp = Accents.PATTERN) String accent,
            @Size(max = 500) @Pattern(regexp = ActivityTexts.IMAGE) String imageUrl,
            @NotNull @DecimalMin("0.01") @Digits(integer = 4, fraction = 2) BigDecimal reward,
            @NotNull Instant opensAt,
            @NotNull Instant closesAt,
            @Min(1) @Max(100_000) Integer maxWinners,
            @NotNull Boolean active,
            Integer revision) {
    }

    public record AdminQuest(
            UUID id,
            String slug,
            LocalizedText title,
            LocalizedText description,
            String accent,
            String imageUrl,
            BigDecimal reward,
            Instant opensAt,
            Instant closesAt,
            Integer maxWinners,
            int approvedCount,
            long pendingCount,
            boolean active,
            int revision,
            Instant updatedAt) {

        static AdminQuest from(Quest quest, long pendingCount) {
            return new AdminQuest(
                    quest.getId(),
                    quest.getSlug(),
                    quest.getTitle(),
                    quest.getDescription(),
                    quest.getAccent(),
                    quest.getImageUrl(),
                    Money.of(quest.getReward()),
                    quest.getOpensAt(),
                    quest.getClosesAt(),
                    quest.getMaxWinners(),
                    quest.getApprovedCount(),
                    pendingCount,
                    quest.isActive(),
                    quest.getRevision(),
                    quest.getUpdatedAt());
        }
    }

    public record SubmissionDecision(
            @NotNull SubmissionStatus status, @NotNull Integer revision, @Size(max = 300) String reason) {
    }

    public record AdminSubmission(
            UUID id,
            String name,
            String phone,
            String email,
            String answer,
            BigDecimal reward,
            SubmissionStatus status,
            int revision,
            String reason,
            String reviewerName,
            Instant reviewedAt,
            Instant submittedAt) {

        static AdminSubmission from(QuestSubmission submission, UserContact customer, UserContact reviewer) {
            return new AdminSubmission(
                    submission.getId(),
                    customer == null ? null : customer.name(),
                    customer == null ? null : customer.phone(),
                    customer == null ? null : customer.email(),
                    submission.getAnswer(),
                    Money.of(submission.getReward()),
                    submission.getStatus(),
                    submission.getRevision(),
                    submission.getReason(),
                    reviewer == null ? null : reviewer.name(),
                    submission.getReviewedAt(),
                    submission.getSubmittedAt());
        }
    }
}
