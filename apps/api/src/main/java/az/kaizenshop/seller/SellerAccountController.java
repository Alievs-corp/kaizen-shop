package az.kaizenshop.seller;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.seller.SellerAccountDtos.SellerAccount;
import az.kaizenshop.seller.SellerAccountDtos.SellerStatement;
import az.kaizenshop.seller.SellerAccountDtos.SellerStatistics;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/seller")
@PreAuthorize("hasRole('SELLER')")
@SecurityRequirement(name = "bearerAuth")
public class SellerAccountController {

    private final SellerService sellers;
    private final SellerAccountService accounts;

    public SellerAccountController(SellerService sellers, SellerAccountService accounts) {
        this.sellers = sellers;
        this.accounts = accounts;
    }

    @GetMapping("/account")
    public ApiResponse<SellerAccount> account() {
        return ApiResponse.ok(accounts.account(own()));
    }

    @GetMapping("/entries")
    public ApiResponse<PageResponse<SellerStatement>> entries(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) SellerEntryKind kind,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(accounts.entries(own(), q, kind, sort, page, size));
    }

    @GetMapping("/statistics")
    public ApiResponse<SellerStatistics> statistics(
            @RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(accounts.statistics(own(), from, to));
    }

    private UUID own() {
        return sellers.idOf(CurrentUser.id());
    }
}
