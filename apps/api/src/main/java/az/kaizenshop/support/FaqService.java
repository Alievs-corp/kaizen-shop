package az.kaizenshop.support;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.support.FaqDtos.AdminFaqEntry;
import az.kaizenshop.support.FaqDtos.FaqRequest;
import az.kaizenshop.support.FaqDtos.FaqResponse;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FaqService {

    private static final String ENTITY = "FaqEntry";

    private final FaqRepository entries;
    private final AuditService audit;

    public FaqService(FaqRepository entries, AuditService audit) {
        this.entries = entries;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<FaqResponse> published() {
        return entries.findByActiveTrueOrderBySortOrderAscCreatedAtAsc().stream()
                .map(FaqResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminFaqEntry> list() {
        return entries.findAllByOrderBySortOrderAscCreatedAtAsc().stream()
                .map(AdminFaqEntry::from)
                .toList();
    }

    @Transactional
    public AdminFaqEntry create(FaqRequest request) {
        FaqEntry entry = new FaqEntry();
        apply(entry, request);
        AdminFaqEntry after = AdminFaqEntry.from(entries.saveAndFlush(entry));
        audit.record("FAQ_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminFaqEntry update(UUID id, FaqRequest request) {
        FaqEntry entry = find(id);
        AdminFaqEntry before = AdminFaqEntry.from(entry);
        apply(entry, request);
        entries.flush();
        AdminFaqEntry after = AdminFaqEntry.from(entry);
        audit.record("FAQ_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        FaqEntry entry = find(id);
        AdminFaqEntry before = AdminFaqEntry.from(entry);
        entries.delete(entry);
        entries.flush();
        audit.record("FAQ_DELETE", ENTITY, id, before, null);
    }

    private static void apply(FaqEntry entry, FaqRequest request) {
        entry.setQuestion(request.question().toText());
        entry.setAnswer(request.answer().toText());
        entry.setKeywords(request.keywords() == null ? "" : request.keywords().strip());
        if (request.sortOrder() != null) {
            entry.setSortOrder(request.sortOrder());
        }
        if (request.active() != null) {
            entry.setActive(request.active());
        }
    }

    private FaqEntry find(UUID id) {
        return entries.findById(id).orElseThrow(() -> ApiException.notFound("Question not found"));
    }
}
