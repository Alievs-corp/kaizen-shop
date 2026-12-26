package az.kaizenshop.auth;

import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.security.AuthenticatedUser;
import az.kaizenshop.security.CurrentUser;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/me/sessions")
public class SessionController {

    private final SessionService sessions;

    public SessionController(SessionService sessions) {
        this.sessions = sessions;
    }

    @GetMapping
    public ApiResponse<List<SessionResponse>> list() {
        AuthenticatedUser user = CurrentUser.get();
        return ApiResponse.ok(sessions.list(user.id(), user.sessionId()));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> close(@PathVariable UUID id) {
        sessions.close(CurrentUser.id(), id);
        return ApiResponse.ok("Signed out", null);
    }

    @DeleteMapping
    public ApiResponse<Void> closeAll() {
        sessions.closeAll(CurrentUser.id());
        return ApiResponse.ok("Signed out everywhere", null);
    }
}
