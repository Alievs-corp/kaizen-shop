package az.kaizenshop.settings;

import az.kaizenshop.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SettingsController {

    private final SettingsService settings;

    public SettingsController(SettingsService settings) {
        this.settings = settings;
    }

    @GetMapping("/settings")
    public ApiResponse<SettingsResponse> settings() {
        return ApiResponse.ok(settings.current());
    }
}
