package az.kaizenshop.activity;

import az.kaizenshop.activity.QuestDtos.OwnSubmission;
import az.kaizenshop.activity.QuestDtos.QuestCard;
import az.kaizenshop.activity.QuestDtos.QuestDetail;
import az.kaizenshop.activity.QuestDtos.SubmissionRequest;
import az.kaizenshop.activity.QuestDtos.SubmissionView;
import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class QuestController {

    private final QuestService quests;

    public QuestController(QuestService quests) {
        this.quests = quests;
    }

    @GetMapping("/activity/quests")
    public ApiResponse<PageResponse<QuestCard>> list(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(quests.list(page, size));
    }

    @GetMapping("/activity/quests/{slug}")
    public ApiResponse<QuestDetail> detail(@PathVariable String slug) {
        return ApiResponse.ok(quests.detail(slug));
    }

    @GetMapping("/activity/quests/{slug}/submission")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<SubmissionView> status(@PathVariable String slug) {
        return ApiResponse.ok(quests.status(slug, CurrentUser.id()));
    }

    @PostMapping("/activity/quests/{slug}/submission")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<SubmissionView> submit(
            @PathVariable String slug, @Valid @RequestBody SubmissionRequest request) {
        return ApiResponse.ok(quests.submit(slug, CurrentUser.id(), request.answer()));
    }

    @GetMapping("/me/quest-submissions")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PageResponse<OwnSubmission>> own(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(quests.own(CurrentUser.id(), page, size));
    }
}
