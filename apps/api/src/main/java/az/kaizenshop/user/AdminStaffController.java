package az.kaizenshop.user;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.security.CurrentUser;
import az.kaizenshop.security.Role;
import az.kaizenshop.user.AdminStaffDtos.StaffCreate;
import az.kaizenshop.user.AdminStaffDtos.StaffMember;
import az.kaizenshop.user.AdminStaffDtos.StaffUpdate;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/staff")
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminStaffController {

    private final AdminStaffService service;

    public AdminStaffController(AdminStaffService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<StaffMember>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(service.list(q, role, status, sort, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<StaffMember> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<StaffMember> create(@Valid @RequestBody StaffCreate request) {
        return ApiResponse.ok(service.create(CurrentUser.id(), request));
    }

    @PutMapping("/{id}")
    public ApiResponse<StaffMember> update(@PathVariable UUID id, @Valid @RequestBody StaffUpdate request) {
        return ApiResponse.ok(service.update(CurrentUser.id(), id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> remove(@PathVariable UUID id) {
        service.remove(CurrentUser.id(), id);
        return ApiResponse.ok("Removed", null);
    }
}
