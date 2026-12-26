package az.kaizenshop.activity;

import az.kaizenshop.activity.QuestDtos.OwnSubmission;
import az.kaizenshop.activity.QuestDtos.QuestCard;
import az.kaizenshop.activity.QuestDtos.QuestDetail;
import az.kaizenshop.activity.QuestDtos.SubmissionView;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.PageResponse;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class QuestService {

    private static final Sort LATEST = Sort.by(Sort.Order.desc("closesAt"), Sort.Order.asc("id"));
    private static final Sort NEWEST = Sort.by(Sort.Order.desc("submittedAt"), Sort.Order.asc("id"));

    private final QuestRepository quests;
    private final QuestSubmissionRepository submissions;
    private final EntityManager entityManager;
    private final Clock clock;

    public QuestService(
            QuestRepository quests, QuestSubmissionRepository submissions, EntityManager entityManager, Clock clock) {
        this.quests = quests;
        this.submissions = submissions;
        this.entityManager = entityManager;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<QuestCard> list(Integer page, Integer size) {
        Instant now = clock.instant();
        return PageResponse.of(
                quests.findByActiveTrue(PageResponse.request(page, size, LATEST)), quest -> QuestCard.from(quest, now));
    }

    @Transactional(readOnly = true)
    public QuestDetail detail(String slug) {
        Quest quest = visible(slug);
        return new QuestDetail(
                QuestCard.from(quest, clock.instant()), quest.getDescription().current());
    }

    @Transactional(readOnly = true)
    public SubmissionView status(String slug, UUID userId) {
        return submissions.findByQuestIdAndUserId(visible(slug).getId(), userId)
                .map(SubmissionView::from)
                .orElseGet(SubmissionView::none);
    }

    @Transactional
    public SubmissionView submit(String slug, UUID userId, String answer) {
        Quest quest = quests.lockById(visible(slug).getId()).orElseThrow(QuestService::missing);
        entityManager.refresh(quest);
        QuestSubmission submission =
                submissions.findByQuestIdAndUserId(quest.getId(), userId).orElse(null);
        if (submission != null && submission.getStatus() != SubmissionStatus.REJECTED) {
            throw ApiException.conflict("Already submitted");
        }
        Instant now = clock.instant();
        if (quest.phaseAt(now) != QuestPhase.OPEN) {
            throw ApiException.conflict("Quest is closed");
        }
        if (submission == null) {
            submission = new QuestSubmission();
            submission.setQuest(quest);
            submission.setUserId(userId);
        } else {
            submission.setRevision(submission.getRevision() + 1);
        }
        submission.setAnswer(answer.strip());
        submission.setReward(quest.getReward());
        submission.setStatus(SubmissionStatus.PENDING);
        submission.setReason(null);
        submission.setReviewerId(null);
        submission.setReviewedAt(null);
        submission.setSubmittedAt(now);
        return SubmissionView.from(submissions.saveAndFlush(submission));
    }

    @Transactional(readOnly = true)
    public PageResponse<OwnSubmission> own(UUID userId, Integer page, Integer size) {
        Instant now = clock.instant();
        return PageResponse.of(
                submissions.findByUserIdAndQuestActiveTrue(userId, PageResponse.request(page, size, NEWEST)),
                submission -> new OwnSubmission(
                        submission.getId(),
                        QuestCard.from(submission.getQuest(), now),
                        SubmissionView.from(submission)));
    }

    private Quest visible(String slug) {
        return quests.findBySlug(slug).filter(Quest::isActive).orElseThrow(QuestService::missing);
    }

    private static ApiException missing() {
        return ApiException.notFound("Quest not found");
    }
}
