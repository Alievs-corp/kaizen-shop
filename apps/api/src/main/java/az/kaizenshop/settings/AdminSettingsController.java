package az.kaizenshop.settings;

import az.kaizenshop.common.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/settings")
@PreAuthorize("hasAnyRole('STAFF','ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminSettingsController {

    private final SettingsService settings;

    public AdminSettingsController(SettingsService settings) {
        this.settings = settings;
    }

    @GetMapping
    public ApiResponse<SettingsResponse> settings() {
        return ApiResponse.ok(settings.current());
    }

    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<SettingsResponse> update(@Valid @RequestBody AdminSettingsRequest request) {
        return ApiResponse.ok(settings.update(request));
    }
}
