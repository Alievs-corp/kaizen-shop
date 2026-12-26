package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.Quest;
import az.kaizenshop.activity.QuestRepository;
import az.kaizenshop.activity.QuestSubmissionRepository;
import az.kaizenshop.activity.QuestSubmissionRepository.QuestCount;
import az.kaizenshop.activity.SubmissionStatus;
import az.kaizenshop.activity.admin.AdminQuestDtos.AdminQuest;
import az.kaizenshop.activity.admin.AdminQuestDtos.AdminQuestRequest;
import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminQuestService {

    private static final String ENTITY = "Quest";

    private final QuestRepository quests;
    private final QuestSubmissionRepository submissions;
    private final AuditService audit;

    public AdminQuestService(QuestRepository quests, QuestSubmissionRepository submissions, AuditService audit) {
        this.quests = quests;
        this.submissions = submissions;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminQuest> list() {
        Map<UUID, Long> pending = submissions.countByQuest(SubmissionStatus.PENDING).stream()
                .collect(Collectors.toMap(QuestCount::questId, QuestCount::total));
        return quests.findAllByOrderByClosesAtDescSlugAsc().stream()
                .map(quest -> AdminQuest.from(quest, pending.getOrDefault(quest.getId(), 0L)))
                .toList();
    }

    @Transactional
    public AdminQuest create(AdminQuestRequest request) {
        Quest quest = new Quest();
        apply(quest, request);
        AdminQuest after = AdminQuest.from(quests.saveAndFlush(quest), 0);
        audit.record("QUEST_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminQuest update(UUID id, AdminQuestRequest request) {
        Quest quest = lock(id);
        if (request.revision() == null) {
            throw ApiException.invalid("revision", "Required");
        }
        if (request.revision() != quest.getRevision()) {
            throw ApiException.conflict("This quest has changed, read it again");
        }
        AdminQuest before = row(quest);
        if (request.maxWinners() != null && request.maxWinners() < quest.getApprovedCount()) {
            throw ApiException.invalid("maxWinners", "Must not be below the number rewarded");
        }
        apply(quest, request);
        quest.setRevision(quest.getRevision() + 1);
        quests.flush();
        AdminQuest after = row(quest);
        audit.record("QUEST_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        Quest quest = lock(id);
        if (submissions.existsByQuestId(id)) {
            throw ApiException.conflict("Quest has submissions");
        }
        AdminQuest before = row(quest);
        quests.delete(quest);
        quests.flush();
        audit.record("QUEST_DELETE", ENTITY, id, before, null);
    }

    private void apply(Quest quest, AdminQuestRequest request) {
        if (!request.closesAt().isAfter(request.opensAt())) {
            throw ApiException.invalid("closesAt", "Must be after the start");
        }
        quest.setSlug(
                ActivityTexts.slugFor(request.slug(), request.title().az(), slug -> taken(slug, quest.getId())));
        quest.setTitle(request.title().toText());
        quest.setDescription(request.description().toText());
        quest.setAccent(request.accent());
        quest.setImageUrl(request.imageUrl());
        quest.setReward(Money.of(request.reward()));
        quest.setOpensAt(request.opensAt());
        quest.setClosesAt(request.closesAt());
        quest.setMaxWinners(request.maxWinners());
        quest.setActive(request.active());
    }

    private AdminQuest row(Quest quest) {
        return AdminQuest.from(quest, submissions.countByQuestIdAndStatus(quest.getId(), SubmissionStatus.PENDING));
    }

    private boolean taken(String slug, UUID id) {
        return quests.findBySlug(slug).filter(other -> !other.getId().equals(id)).isPresent();
    }

    private Quest lock(UUID id) {
        return quests.lockById(id).orElseThrow(() -> ApiException.notFound("Quest not found"));
    }
}
