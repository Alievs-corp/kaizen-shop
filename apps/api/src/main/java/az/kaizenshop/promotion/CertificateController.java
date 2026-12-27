package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.promotion.CertificateSaleDtos.CertificateCode;
import az.kaizenshop.promotion.CertificateSaleDtos.CertificateOffer;
import az.kaizenshop.promotion.CertificateSaleDtos.OwnCertificate;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CertificateController {

    private final CertificateSaleService sales;
    private final CertificatePurchaseService purchases;

    public CertificateController(CertificateSaleService sales, CertificatePurchaseService purchases) {
        this.sales = sales;
        this.purchases = purchases;
    }

    @GetMapping("/certificates/offer")
    public ApiResponse<CertificateOffer> offer() {
        return ApiResponse.ok(sales.offer());
    }

    @GetMapping("/me/certificates")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<PageResponse<OwnCertificate>> list(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(purchases.list(CurrentUser.id(), page, size));
    }

    @GetMapping("/me/certificates/{id}")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<OwnCertificate> get(@PathVariable UUID id) {
        return ApiResponse.ok(purchases.get(CurrentUser.id(), id));
    }

    @GetMapping("/me/certificates/{id}/code")
    @SecurityRequirement(name = "bearerAuth")
    public ApiResponse<CertificateCode> code(@PathVariable UUID id) {
        return ApiResponse.ok(purchases.code(CurrentUser.id(), id));
    }
}
