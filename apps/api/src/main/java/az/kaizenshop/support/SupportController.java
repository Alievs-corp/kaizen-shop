package az.kaizenshop.support;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.support.AssistantDtos.AssistantAnswer;
import az.kaizenshop.support.AssistantDtos.AssistantQuestion;
import az.kaizenshop.support.FaqDtos.FaqResponse;
import az.kaizenshop.support.SupportDtos.ConversationResponse;
import az.kaizenshop.support.SupportDtos.MessageRequest;
import az.kaizenshop.support.SupportDtos.MessageResponse;
import az.kaizenshop.support.SupportDtos.ReadRequest;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/support")
public class SupportController {

    private final FaqService faq;
    private final AssistantService assistant;
    private final SupportService support;

    public SupportController(FaqService faq, AssistantService assistant, SupportService support) {
        this.faq = faq;
        this.assistant = assistant;
        this.support = support;
    }

    @GetMapping("/faq")
    public ApiResponse<List<FaqResponse>> faq() {
        return ApiResponse.ok(faq.published());
    }

    @PostMapping("/assistant")
    public ApiResponse<AssistantAnswer> ask(
            @Valid @RequestBody AssistantQuestion question, HttpServletRequest request) {
        String visitor = CurrentUser.find().map(user -> user.id().toString()).orElseGet(request::getRemoteAddr);
        return ApiResponse.ok(assistant.answer(visitor, question.question()));
    }

    @GetMapping("/conversations")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PageResponse<ConversationResponse>> conversations(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(support.list(CurrentUser.id(), page, size));
    }

    @PostMapping("/conversations")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<ConversationResponse> start(@Valid @RequestBody MessageRequest message) {
        return ApiResponse.ok(support.start(CurrentUser.id(), message.text()));
    }

    @GetMapping("/conversations/{id}/messages")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PageResponse<MessageResponse>> messages(
            @PathVariable UUID id,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(support.messages(CurrentUser.id(), id, page, size));
    }

    @PostMapping("/conversations/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<MessageResponse> write(@PathVariable UUID id, @Valid @RequestBody MessageRequest message) {
        return ApiResponse.ok(support.write(CurrentUser.id(), id, message.text()));
    }

    @PostMapping("/conversations/{id}/read")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<Void> read(@PathVariable UUID id, @Valid @RequestBody ReadRequest request) {
        support.markRead(CurrentUser.id(), id, request.messageId());
        return ApiResponse.ok("Read", null);
    }
}
