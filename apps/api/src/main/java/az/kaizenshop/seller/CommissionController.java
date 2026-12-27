package az.kaizenshop.seller;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.seller.CommissionDtos.CommissionRates;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/commission")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class CommissionController {

    private final CommissionService service;

    public CommissionController(CommissionService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<CommissionRates> rates() {
        return ApiResponse.ok(service.rates());
    }

    @PutMapping
    public ApiResponse<CommissionRates> update(@Valid @RequestBody CommissionRates request) {
        return ApiResponse.ok(service.update(request));
    }
}
