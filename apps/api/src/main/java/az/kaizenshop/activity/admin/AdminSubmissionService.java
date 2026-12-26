package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.Quest;
import az.kaizenshop.activity.QuestRepository;
import az.kaizenshop.activity.QuestSubmission;
import az.kaizenshop.activity.QuestSubmissionRepository;
import az.kaizenshop.activity.SubmissionStatus;
import az.kaizenshop.activity.admin.AdminQuestDtos.AdminSubmission;
import az.kaizenshop.activity.admin.AdminQuestDtos.SubmissionDecision;
import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.ColumnSort;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.common.SearchText;
import az.kaizenshop.loyalty.LoyaltyService;
import az.kaizenshop.user.UserContact;
import az.kaizenshop.user.UserService;
import jakarta.persistence.criteria.Predicate;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminSubmissionService {

    private static final Sort OLDEST = Sort.by(Sort.Order.asc("submittedAt"));
    private static final Map<String, String> COLUMNS =
            Map.of("submitted", "submittedAt", "status", "status", "reward", "reward");

    private final QuestRepository quests;
    private final QuestSubmissionRepository submissions;
    private final LoyaltyService loyalty;
    private final UserService users;
    private final AuditService audit;
    private final Clock clock;

    public AdminSubmissionService(
            QuestRepository quests,
            QuestSubmissionRepository submissions,
            LoyaltyService loyalty,
            UserService users,
            AuditService audit,
            Clock clock) {
        this.quests = quests;
        this.submissions = submissions;
        this.loyalty = loyalty;
        this.users = users;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminSubmission> list(
            UUID questId, String query, SubmissionStatus status, String sort, Integer page, Integer size) {
        if (!quests.existsById(questId)) {
            throw missingQuest();
        }
        Page<QuestSubmission> found = submissions.findAll(
                matching(questId, query, status),
                PageResponse.request(page, size, ColumnSort.parse(sort, COLUMNS, OLDEST)));
        Map<UUID, UserContact> contacts = contacts(found.getContent());
        return PageResponse.of(found, submission -> row(submission, contacts));
    }

    @Transactional
    public AdminSubmission decide(UUID questId, UUID id, UUID reviewerId, SubmissionDecision decision) {
        Quest quest = quests.lockById(questId).orElseThrow(AdminSubmissionService::missingQuest);
        QuestSubmission submission = submissions.findByIdAndQuestId(id, questId)
                .orElseThrow(() -> ApiException.notFound("Submission not found"));
        if (submission.getRevision() != decision.revision()) {
            throw ApiException.conflict("This submission has changed, read it again");
        }
        if (submission.getUserId().equals(reviewerId)) {
            throw ApiException.conflict("You cannot review your own submission");
        }
        if (decision.status() == SubmissionStatus.PENDING || decision.status() == submission.getStatus()) {
            throw ApiException.invalid("status", "Choose another status");
        }
        AdminSubmission before = row(submission, contacts(List.of(submission)));
        if (decision.status() == SubmissionStatus.APPROVED) {
            approve(quest, submission);
        } else {
            reject(quest, submission, decision.reason());
        }
        submission.setRevision(submission.getRevision() + 1);
        submission.setReviewerId(reviewerId);
        submission.setReviewedAt(clock.instant());
        submissions.flush();
        AdminSubmission after = row(submission, contacts(List.of(submission)));
        audit.record("QUEST_SUBMISSION_STATUS", "QuestSubmission", id, before, after);
        return after;
    }

    private void approve(Quest quest, QuestSubmission submission) {
        if (quest.full()) {
            throw ApiException.conflict("All rewards of this quest are taken");
        }
        UUID awardId = UUID.randomUUID();
        loyalty.awardQuest(submission.getUserId(), submission.getId(), awardId, submission.getReward());
        quest.setApprovedCount(quest.getApprovedCount() + 1);
        submission.setAwardId(awardId);
        submission.setReason(null);
        submission.setStatus(SubmissionStatus.APPROVED);
    }

    private void reject(Quest quest, QuestSubmission submission, String reason) {
        if (reason == null || reason.isBlank()) {
            throw ApiException.invalid("reason", "Write the reason");
        }
        if (submission.getStatus() == SubmissionStatus.APPROVED) {
            loyalty.takeBackQuest(submission.getAwardId());
            quest.setApprovedCount(quest.getApprovedCount() - 1);
            submission.setAwardId(null);
        }
        submission.setReason(reason.strip());
        submission.setStatus(SubmissionStatus.REJECTED);
    }

    private Specification<QuestSubmission> matching(UUID questId, String query, SubmissionStatus status) {
        Set<UUID> customers = query == null || query.isBlank() ? Set.of() : users.idsMatching(query);
        return (root, criteria, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("quest").get("id"), questId));
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (query != null && !query.isBlank()) {
                Predicate answer =
                        cb.like(SearchText.folded(cb, root.get("answer")), SearchText.contains(query));
                predicates.add(customers.isEmpty() ? answer : cb.or(answer, root.get("userId").in(customers)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private Map<UUID, UserContact> contacts(List<QuestSubmission> found) {
        return users.contactsOf(found.stream()
                .flatMap(submission -> Stream.of(submission.getUserId(), submission.getReviewerId()))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet()));
    }

    private static AdminSubmission row(QuestSubmission submission, Map<UUID, UserContact> contacts) {
        UUID reviewerId = submission.getReviewerId();
        return AdminSubmission.from(
                submission,
                contacts.get(submission.getUserId()),
                reviewerId == null ? null : contacts.get(reviewerId));
    }

    private static ApiException missingQuest() {
        return ApiException.notFound("Quest not found");
    }
}
