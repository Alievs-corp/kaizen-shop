package az.kaizenshop.loyalty;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class LoyaltyController {

    private final LoyaltyService loyalty;

    public LoyaltyController(LoyaltyService loyalty) {
        this.loyalty = loyalty;
    }

    @GetMapping("/loyalty")
    public ApiResponse<LoyaltyProgramme> programme() {
        return ApiResponse.ok(LoyaltyProgramme.from(loyalty.rules()));
    }

    @GetMapping("/me/bonuses")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<BonusStanding> standing() {
        return ApiResponse.ok(loyalty.standing(CurrentUser.id()));
    }

    @GetMapping("/me/bonuses/entries")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PageResponse<BonusEntryResponse>> history(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(loyalty.history(CurrentUser.id(), page, size));
    }
}
