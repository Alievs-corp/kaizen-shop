package az.kaizenshop.loyalty;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.loyalty.AdminLoyaltyDtos.AdjustmentRequest;
import az.kaizenshop.loyalty.AdminLoyaltyDtos.AdminBonusAccount;
import az.kaizenshop.loyalty.AdminLoyaltyDtos.AdminBonusEntry;
import az.kaizenshop.loyalty.AdminLoyaltyDtos.RulesRequest;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/loyalty")
@PreAuthorize("hasAnyRole('STAFF','ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminLoyaltyController {

    private final AdminLoyaltyService service;

    public AdminLoyaltyController(AdminLoyaltyService service) {
        this.service = service;
    }

    @GetMapping("/rules")
    public ApiResponse<LoyaltyProgramme> rules() {
        return ApiResponse.ok(service.rules());
    }

    @PutMapping("/rules")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<LoyaltyProgramme> update(@Valid @RequestBody RulesRequest request) {
        return ApiResponse.ok(service.update(request));
    }

    @GetMapping("/accounts")
    public ApiResponse<PageResponse<AdminBonusAccount>> accounts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.accounts(q, sort, page, size));
    }

    @GetMapping("/accounts/{userId}/entries")
    public ApiResponse<PageResponse<AdminBonusEntry>> entries(
            @PathVariable UUID userId,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.entries(userId, page, size));
    }

    @PostMapping("/accounts/{userId}/adjustments")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<BonusStanding> adjust(
            @PathVariable UUID userId, @Valid @RequestBody AdjustmentRequest request) {
        return ApiResponse.ok(service.adjust(CurrentUser.id(), userId, request));
    }
}
