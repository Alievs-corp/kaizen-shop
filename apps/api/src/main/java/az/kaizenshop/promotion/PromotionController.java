package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/me")
@SecurityRequirement(name = "bearerAuth")
public class PromotionController {

    public record ReferralRequest(@NotBlank @Size(max = 40) String code) {
    }

    private final PromoCodeService codes;
    private final ReferralService referrals;

    public PromotionController(PromoCodeService codes, ReferralService referrals) {
        this.codes = codes;
        this.referrals = referrals;
    }

    @GetMapping("/offers")
    public ApiResponse<List<PersonalOffer>> offers() {
        return ApiResponse.ok(codes.offers(CurrentUser.id()));
    }

    @GetMapping("/referral")
    public ApiResponse<ReferralStatus> referral() {
        return ApiResponse.ok(referrals.status(CurrentUser.id()));
    }

    @PostMapping("/referral")
    public ApiResponse<ReferralStatus> accept(@Valid @RequestBody ReferralRequest request) {
        return ApiResponse.ok(referrals.accept(CurrentUser.id(), request.code()));
    }
}
