package az.kaizenshop.user;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/me")
public class MeController {

    private final UserService users;

    public MeController(UserService users) {
        this.users = users;
    }

    @GetMapping
    public ApiResponse<UserResponse> me() {
        return ApiResponse.ok(UserResponse.from(users.get(CurrentUser.id())));
    }

    @PatchMapping
    public ApiResponse<UserResponse> update(@Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok(UserResponse.from(users.updateProfile(CurrentUser.id(), request)));
    }
}
