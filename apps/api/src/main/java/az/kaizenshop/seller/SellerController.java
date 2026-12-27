package az.kaizenshop.seller;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.seller.SellerDtos.SellerProfile;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/seller")
@PreAuthorize("hasRole('SELLER')")
@SecurityRequirement(name = "bearerAuth")
public class SellerController {

    private final SellerService sellers;

    public SellerController(SellerService sellers) {
        this.sellers = sellers;
    }

    @GetMapping("/me")
    public ApiResponse<SellerProfile> me() {
        return ApiResponse.ok(sellers.profile(CurrentUser.id()));
    }
}
