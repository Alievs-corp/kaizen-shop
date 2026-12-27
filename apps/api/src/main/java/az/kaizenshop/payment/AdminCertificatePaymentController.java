package az.kaizenshop.payment;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.payment.PaymentDtos.AdminPurchase;
import az.kaizenshop.payment.PaymentDtos.CertificateRefundRequest;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/certificates/{id}")
@PreAuthorize("hasAuthority('LOYALTY')")
@SecurityRequirement(name = "bearerAuth")
public class AdminCertificatePaymentController {

    private final CertificateRefundService refunds;

    public AdminCertificatePaymentController(CertificateRefundService refunds) {
        this.refunds = refunds;
    }

    @GetMapping("/purchase")
    public ApiResponse<AdminPurchase> purchase(@PathVariable UUID id) {
        return ApiResponse.ok(refunds.view(id));
    }

    @PostMapping("/refund")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('LOYALTY') and hasAuthority('ORDERS')")
    public ApiResponse<AdminPurchase> refund(
            @PathVariable UUID id, @Valid @RequestBody CertificateRefundRequest request) {
        refunds.refund(CurrentUser.id(), id, request);
        return ApiResponse.ok(refunds.view(id));
    }
}
