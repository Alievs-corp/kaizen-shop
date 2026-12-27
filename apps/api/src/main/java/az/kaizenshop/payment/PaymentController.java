package az.kaizenshop.payment;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.payment.PaymentDtos.PaymentOrder;
import az.kaizenshop.payment.PaymentDtos.PaymentPage;
import az.kaizenshop.promotion.CertificateSaleDtos.PurchaseRequest;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PaymentController {

    private final PaymentService payments;

    public PaymentController(PaymentService payments) {
        this.payments = payments;
    }

    @PostMapping("/me/orders/{id}/payment")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PaymentPage> start(@PathVariable UUID id) {
        return ApiResponse.ok(new PaymentPage(payments.start(CurrentUser.id(), id)));
    }

    @PostMapping("/me/certificates")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PaymentPage> buyCertificate(@Valid @RequestBody PurchaseRequest request) {
        return ApiResponse.ok(new PaymentPage(payments.buyCertificate(CurrentUser.id(), request)));
    }

    @PostMapping("/payments/{id}/callback")
    public ApiResponse<PaymentOrder> callback(@PathVariable UUID id) {
        return ApiResponse.ok(PaymentOrder.from(payments.confirm(id)));
    }
}
