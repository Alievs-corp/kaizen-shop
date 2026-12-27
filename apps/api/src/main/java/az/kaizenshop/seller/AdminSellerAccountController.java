package az.kaizenshop.seller;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.seller.SellerAccountDtos.PayoutRequest;
import az.kaizenshop.seller.SellerAccountDtos.SellerAccount;
import az.kaizenshop.seller.SellerAccountDtos.SellerStatement;
import az.kaizenshop.seller.SellerAccountDtos.SellerStatistics;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/sellers/{sellerId}")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminSellerAccountController {

    private final SellerAccountService service;

    public AdminSellerAccountController(SellerAccountService service) {
        this.service = service;
    }

    @GetMapping("/account")
    public ApiResponse<SellerAccount> account(@PathVariable UUID sellerId) {
        return ApiResponse.ok(service.account(sellerId));
    }

    @GetMapping("/entries")
    public ApiResponse<PageResponse<SellerStatement>> entries(
            @PathVariable UUID sellerId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) SellerEntryKind kind,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.entries(sellerId, q, kind, sort, page, size));
    }

    @GetMapping("/statistics")
    public ApiResponse<SellerStatistics> statistics(
            @PathVariable UUID sellerId,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        return ApiResponse.ok(service.statistics(sellerId, from, to));
    }

    @PostMapping("/payouts")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<SellerAccount> payOut(
            @PathVariable UUID sellerId, @Valid @RequestBody PayoutRequest request) {
        return ApiResponse.ok(service.payOut(CurrentUser.id(), sellerId, request));
    }

    @PostMapping("/payouts/{payoutId}/cancel")
    public ApiResponse<SellerAccount> cancelPayout(@PathVariable UUID sellerId, @PathVariable UUID payoutId) {
        return ApiResponse.ok(service.cancelPayout(CurrentUser.id(), sellerId, payoutId));
    }
}
