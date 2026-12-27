package az.kaizenshop.payment;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.payment.PaymentDtos.OrderPayments;
import az.kaizenshop.payment.PaymentDtos.RefundRequest;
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
@RequestMapping("/admin/orders/{orderId}")
@PreAuthorize("hasAuthority('ORDERS')")
@SecurityRequirement(name = "bearerAuth")
public class AdminPaymentController {

    private final RefundService refunds;

    public AdminPaymentController(RefundService refunds) {
        this.refunds = refunds;
    }

    @GetMapping("/payments")
    public ApiResponse<OrderPayments> view(@PathVariable UUID orderId) {
        return ApiResponse.ok(refunds.view(orderId));
    }

    @PostMapping("/refunds")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<OrderPayments> refund(@PathVariable UUID orderId, @Valid @RequestBody RefundRequest request) {
        refunds.refund(CurrentUser.id(), orderId, request);
        return ApiResponse.ok(refunds.view(orderId));
    }
}
