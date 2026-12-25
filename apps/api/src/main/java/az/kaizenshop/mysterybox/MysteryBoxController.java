package az.kaizenshop.mysterybox;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.mysterybox.MysteryBoxDtos.BoxDetail;
import az.kaizenshop.mysterybox.MysteryBoxDtos.BoxSummary;
import az.kaizenshop.mysterybox.MysteryBoxDtos.OwnBox;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MysteryBoxController {

    private final MysteryBoxService service;

    public MysteryBoxController(MysteryBoxService service) {
        this.service = service;
    }

    @GetMapping("/mystery-boxes")
    public ApiResponse<List<BoxSummary>> list() {
        return ApiResponse.ok(service.list());
    }

    @GetMapping("/mystery-boxes/{slug}")
    public ApiResponse<BoxDetail> detail(@PathVariable String slug) {
        return ApiResponse.ok(service.detail(slug));
    }

    @GetMapping("/me/mystery-boxes")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PageResponse<OwnBox>> bought(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.bought(CurrentUser.id(), page, size));
    }
}
