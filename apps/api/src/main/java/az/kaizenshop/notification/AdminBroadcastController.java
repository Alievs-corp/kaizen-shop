package az.kaizenshop.notification;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.notification.BroadcastDtos.AdminBroadcast;
import az.kaizenshop.notification.BroadcastDtos.Audience;
import az.kaizenshop.notification.BroadcastDtos.BroadcastRequest;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/broadcasts")
@PreAuthorize("hasAnyRole('STAFF','ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminBroadcastController {

    private final AdminBroadcastService service;

    public AdminBroadcastController(AdminBroadcastService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<AdminBroadcast>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) BroadcastStatus status,
            @RequestParam(required = false) BroadcastChannel channel,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.list(q, status, channel, sort, page, size));
    }

    @GetMapping("/audience")
    public ApiResponse<Audience> audience() {
        return ApiResponse.ok(service.audience());
    }

    @GetMapping("/{id}")
    public ApiResponse<AdminBroadcast> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminBroadcast> create(@Valid @RequestBody BroadcastRequest request) {
        return ApiResponse.ok(service.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<AdminBroadcast> update(@PathVariable UUID id, @Valid @RequestBody BroadcastRequest request) {
        return ApiResponse.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ApiResponse.ok("Deleted", null);
    }

    @PostMapping("/{id}/send")
    public ApiResponse<AdminBroadcast> send(@PathVariable UUID id) {
        return ApiResponse.ok(service.send(id));
    }

    @PostMapping("/{id}/cancel")
    public ApiResponse<AdminBroadcast> cancel(@PathVariable UUID id) {
        return ApiResponse.ok(service.cancel(id));
    }

    @PostMapping("/{id}/retry")
    public ApiResponse<AdminBroadcast> retry(@PathVariable UUID id) {
        return ApiResponse.ok(service.retry(id));
    }
}
