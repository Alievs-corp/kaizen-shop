package az.kaizenshop.activity.admin;

import az.kaizenshop.common.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.List;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/activity/giveaways")
@PreAuthorize("hasAnyRole('STAFF','ADMIN')")
@SecurityRequirement(name = "bearerAuth")
public class AdminGiveawayController {

    private final AdminGiveawayService service;

    public AdminGiveawayController(AdminGiveawayService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<List<AdminGiveaway>> list() {
        return ApiResponse.ok(service.list());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AdminGiveaway> create(@Valid @RequestBody AdminGiveawayRequest request) {
        return ApiResponse.ok(service.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<AdminGiveaway> update(@PathVariable UUID id, @Valid @RequestBody AdminGiveawayRequest request) {
        return ApiResponse.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ApiResponse.ok("Deleted", null);
    }

    @GetMapping("/{id}/entries")
    public ApiResponse<AdminGiveawayEntries> entries(@PathVariable UUID id) {
        return ApiResponse.ok(service.entries(id));
    }

    @PostMapping("/{id}/draw")
    public ApiResponse<AdminGiveawayEntries> draw(
            @PathVariable UUID id, @Valid @RequestBody AdminDrawRequest request) {
        return ApiResponse.ok(service.draw(id, request));
    }
}
