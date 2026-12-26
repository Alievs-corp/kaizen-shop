package az.kaizenshop.activity.admin;

import az.kaizenshop.activity.SubmissionStatus;
import az.kaizenshop.activity.admin.AdminQuestDtos.AdminQuest;
import az.kaizenshop.activity.admin.AdminQuestDtos.AdminQuestRequest;
import az.kaizenshop.activity.admin.AdminQuestDtos.AdminSubmission;
import az.kaizenshop.activity.admin.AdminQuestDtos.SubmissionDecision;
import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/activity/quests")
@PreAuthorize("hasAnyRole('STAFF','ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminQuestController {

    private final AdminQuestService quests;
    private final AdminSubmissionService submissions;

    public AdminQuestController(AdminQuestService quests, AdminSubmissionService submissions) {
        this.quests = quests;
        this.submissions = submissions;
    }

    @GetMapping
    public ApiResponse<List<AdminQuest>> list() {
        return ApiResponse.ok(quests.list());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<AdminQuest> create(@Valid @RequestBody AdminQuestRequest request) {
        return ApiResponse.ok(quests.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<AdminQuest> update(@PathVariable UUID id, @Valid @RequestBody AdminQuestRequest request) {
        return ApiResponse.ok(quests.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        quests.delete(id);
        return ApiResponse.ok("Deleted", null);
    }

    @GetMapping("/{id}/submissions")
    public ApiResponse<PageResponse<AdminSubmission>> submissions(
            @PathVariable UUID id,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) SubmissionStatus status,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(submissions.list(id, q, status, sort, page, size));
    }

    @PatchMapping("/{id}/submissions/{submissionId}/status")
    public ApiResponse<AdminSubmission> decide(
            @PathVariable UUID id,
            @PathVariable UUID submissionId,
            @Valid @RequestBody SubmissionDecision decision) {
        return ApiResponse.ok(submissions.decide(id, submissionId, CurrentUser.id(), decision));
    }
}
