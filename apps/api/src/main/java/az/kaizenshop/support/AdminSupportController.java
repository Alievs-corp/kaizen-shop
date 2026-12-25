package az.kaizenshop.support;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.support.SupportDtos.AdminConversation;
import az.kaizenshop.support.SupportDtos.AdminMessage;
import az.kaizenshop.support.SupportDtos.AssigneeChange;
import az.kaizenshop.support.SupportDtos.ConversationStatusChange;
import az.kaizenshop.support.SupportDtos.MessageRequest;
import az.kaizenshop.support.SupportDtos.ReadRequest;
import az.kaizenshop.user.UserContact;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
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
@RequestMapping("/admin/support")
@PreAuthorize("hasAnyRole('STAFF','ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminSupportController {

    private final AdminSupportService service;

    public AdminSupportController(AdminSupportService service) {
        this.service = service;
    }

    @GetMapping("/staff")
    public ApiResponse<List<UserContact>> staff() {
        return ApiResponse.ok(service.staff());
    }

    @GetMapping("/conversations")
    public ApiResponse<PageResponse<AdminConversation>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ConversationStatus status,
            @RequestParam(required = false) String assignee,
            @RequestParam(defaultValue = "false") boolean unread,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.list(CurrentUser.id(), q, status, assignee, unread, sort, page, size));
    }

    @GetMapping("/conversations/{id}")
    public ApiResponse<AdminConversation> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(id));
    }

    @GetMapping("/conversations/{id}/messages")
    public ApiResponse<PageResponse<AdminMessage>> messages(
            @PathVariable UUID id,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.messages(id, page, size));
    }

    @PostMapping("/conversations/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminMessage> reply(@PathVariable UUID id, @Valid @RequestBody MessageRequest message) {
        return ApiResponse.ok(service.reply(CurrentUser.id(), id, message.text()));
    }

    @PostMapping("/conversations/{id}/read")
    public ApiResponse<Void> read(@PathVariable UUID id, @Valid @RequestBody ReadRequest request) {
        service.markRead(id, request.messageId());
        return ApiResponse.ok("Read", null);
    }

    @PatchMapping("/conversations/{id}/status")
    public ApiResponse<AdminConversation> changeStatus(
            @PathVariable UUID id, @Valid @RequestBody ConversationStatusChange change) {
        return ApiResponse.ok(service.changeStatus(id, change.status()));
    }

    @PutMapping("/conversations/{id}/assignee")
    public ApiResponse<AdminConversation> assign(@PathVariable UUID id, @RequestBody AssigneeChange change) {
        return ApiResponse.ok(service.assign(id, change.assigneeId()));
    }
}
