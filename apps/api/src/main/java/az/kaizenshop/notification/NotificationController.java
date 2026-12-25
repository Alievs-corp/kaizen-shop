package az.kaizenshop.notification;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.notification.PreferenceDtos.PreferencesRequest;
import az.kaizenshop.notification.PreferenceDtos.PreferencesResponse;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/notifications")
@SecurityRequirement(name = "bearerAuth")
public class NotificationController {

    private final NotificationService service;
    private final PreferenceService preferences;

    public NotificationController(NotificationService service, PreferenceService preferences) {
        this.service = service;
        this.preferences = preferences;
    }

    @GetMapping
    public ApiResponse<PageResponse<NotificationResponse>> list(
            @RequestParam(defaultValue = "false") boolean unread,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.list(CurrentUser.id(), unread, page, size));
    }

    @GetMapping("/preferences")
    public ApiResponse<PreferencesResponse> preferences() {
        return ApiResponse.ok(preferences.get(CurrentUser.id()));
    }

    @PutMapping("/preferences")
    public ApiResponse<PreferencesResponse> updatePreferences(@Valid @RequestBody PreferencesRequest request) {
        return ApiResponse.ok(preferences.update(CurrentUser.id(), request));
    }

    @PostMapping("/read")
    public ApiResponse<Void> markRead() {
        service.markRead(CurrentUser.id());
        return ApiResponse.ok(null);
    }
}
