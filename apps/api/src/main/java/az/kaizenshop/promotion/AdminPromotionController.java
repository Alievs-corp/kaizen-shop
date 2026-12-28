package az.kaizenshop.promotion;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.promotion.AdminPromotionDtos.AdminCampaign;
import az.kaizenshop.promotion.AdminPromotionDtos.AdminCertificate;
import az.kaizenshop.promotion.AdminPromotionDtos.AdminCertificateEntry;
import az.kaizenshop.promotion.AdminPromotionDtos.AdminPromoCode;
import az.kaizenshop.promotion.AdminPromotionDtos.CampaignRequest;
import az.kaizenshop.promotion.AdminPromotionDtos.CertificateExpiryChange;
import az.kaizenshop.promotion.AdminPromotionDtos.CertificateRequest;
import az.kaizenshop.promotion.AdminPromotionDtos.CertificateStatusChange;
import az.kaizenshop.promotion.AdminPromotionDtos.IssuedCertificate;
import az.kaizenshop.promotion.AdminPromotionDtos.PromoCodeRequest;
import az.kaizenshop.promotion.CertificateSaleDtos.SaleSettings;
import az.kaizenshop.promotion.CertificateSaleDtos.SaleTerms;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminPromotionController {

    private final AdminCampaignService campaigns;
    private final AdminPromoCodeService codes;
    private final AdminCertificateService certificates;
    private final CertificateSaleService sales;

    public AdminPromotionController(
            AdminCampaignService campaigns,
            AdminPromoCodeService codes,
            AdminCertificateService certificates,
            CertificateSaleService sales) {
        this.campaigns = campaigns;
        this.codes = codes;
        this.certificates = certificates;
        this.sales = sales;
    }

    @GetMapping("/campaigns")
    @PreAuthorize("hasAuthority('LOYALTY')")
    public ApiResponse<List<AdminCampaign>> campaigns() {
        return ApiResponse.ok(campaigns.list());
    }

    @PostMapping("/campaigns")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminCampaign> createCampaign(@Valid @RequestBody CampaignRequest request) {
        return ApiResponse.ok(campaigns.create(request));
    }

    @PutMapping("/campaigns/{id}")
    public ApiResponse<AdminCampaign> updateCampaign(
            @PathVariable UUID id, @Valid @RequestBody CampaignRequest request) {
        return ApiResponse.ok(campaigns.update(id, request));
    }

    @DeleteMapping("/campaigns/{id}")
    public ApiResponse<Void> deleteCampaign(@PathVariable UUID id) {
        campaigns.delete(id);
        return ApiResponse.ok("Deleted", null);
    }

    @GetMapping("/promo-codes")
    @PreAuthorize("hasAuthority('LOYALTY')")
    public ApiResponse<PageResponse<AdminPromoCode>> promoCodes(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) Boolean personal,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(codes.list(q, active, personal, sort, page, size));
    }

    @PostMapping("/promo-codes")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminPromoCode> createPromoCode(@Valid @RequestBody PromoCodeRequest request) {
        return ApiResponse.ok(codes.create(request));
    }

    @PutMapping("/promo-codes/{id}")
    public ApiResponse<AdminPromoCode> updatePromoCode(
            @PathVariable UUID id, @Valid @RequestBody PromoCodeRequest request) {
        return ApiResponse.ok(codes.update(id, request));
    }

    @DeleteMapping("/promo-codes/{id}")
    public ApiResponse<Void> deletePromoCode(@PathVariable UUID id) {
        codes.delete(id);
        return ApiResponse.ok("Deleted", null);
    }

    @GetMapping("/certificates")
    @PreAuthorize("hasAuthority('LOYALTY')")
    public ApiResponse<PageResponse<AdminCertificate>> certificates(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) Boolean purchased,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(certificates.list(q, active, purchased, sort, page, size));
    }

    @GetMapping("/certificate-sales")
    @PreAuthorize("hasAuthority('LOYALTY')")
    public ApiResponse<SaleSettings> certificateSales() {
        return ApiResponse.ok(sales.settings());
    }

    @PutMapping("/certificate-sales")
    public ApiResponse<SaleSettings> updateCertificateSales(@Valid @RequestBody SaleTerms request) {
        return ApiResponse.ok(sales.update(request));
    }

    @GetMapping("/certificates/{id}/entries")
    @PreAuthorize("hasAuthority('LOYALTY')")
    public ApiResponse<List<AdminCertificateEntry>> certificateEntries(@PathVariable UUID id) {
        return ApiResponse.ok(certificates.entries(id));
    }

    @PostMapping("/certificates")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<IssuedCertificate> issueCertificate(@Valid @RequestBody CertificateRequest request) {
        return ApiResponse.ok(certificates.issue(request));
    }

    @PatchMapping("/certificates/{id}/status")
    public ApiResponse<AdminCertificate> changeCertificateStatus(
            @PathVariable UUID id, @Valid @RequestBody CertificateStatusChange change) {
        return ApiResponse.ok(certificates.changeStatus(id, change.active()));
    }

    @PatchMapping("/certificates/{id}/expiry")
    public ApiResponse<AdminCertificate> changeCertificateExpiry(
            @PathVariable UUID id, @Valid @RequestBody CertificateExpiryChange change) {
        return ApiResponse.ok(certificates.changeExpiry(id, change.expiresAt()));
    }
}
