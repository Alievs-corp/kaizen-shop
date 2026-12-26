package az.kaizenshop.auth;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;

public record ClientInfo(String ip, String userAgent) {

    private static final int MAX_USER_AGENT = 300;

    static ClientInfo from(HttpServletRequest request) {
        String agent = request.getHeader(HttpHeaders.USER_AGENT);
        return new ClientInfo(
                request.getRemoteAddr(),
                agent == null || agent.length() <= MAX_USER_AGENT ? agent : agent.substring(0, MAX_USER_AGENT));
    }
}
