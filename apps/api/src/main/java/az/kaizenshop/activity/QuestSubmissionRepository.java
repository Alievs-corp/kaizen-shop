package az.kaizenshop.activity;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QuestSubmissionRepository
        extends JpaRepository<QuestSubmission, UUID>, JpaSpecificationExecutor<QuestSubmission> {

    record QuestCount(UUID questId, long total) {
    }

    Optional<QuestSubmission> findByQuestIdAndUserId(UUID questId, UUID userId);

    Optional<QuestSubmission> findByIdAndQuestId(UUID id, UUID questId);

    boolean existsByQuestId(UUID questId);

    long countByQuestIdAndStatus(UUID questId, SubmissionStatus status);

    @EntityGraph(attributePaths = "quest")
    Page<QuestSubmission> findByUserIdAndQuestActiveTrue(UUID userId, Pageable pageable);

    @Query("select new az.kaizenshop.activity.QuestSubmissionRepository$QuestCount(s.quest.id, count(s)) "
            + "from QuestSubmission s where s.status = :status group by s.quest.id")
    List<QuestCount> countByQuest(@Param("status") SubmissionStatus status);
}
