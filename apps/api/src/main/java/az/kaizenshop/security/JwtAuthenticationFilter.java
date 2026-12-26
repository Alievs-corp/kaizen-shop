package az.kaizenshop.security;

import az.kaizenshop.common.ApiException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String BEARER = "Bearer ";

    private final JwtService jwtService;
    private final AccountAccess access;

    public JwtAuthenticationFilter(JwtService jwtService, AccountAccess access) {
        this.jwtService = jwtService;
        this.access = access;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith(BEARER)) {
            authenticate(header.substring(BEARER.length()).trim());
        }
        chain.doFilter(request, response);
    }

    private void authenticate(String token) {
        try {
            TokenClaims claims = jwtService.parse(token);
            if (claims.type() == TokenType.ACCESS) {
                access.find(claims.userId(), claims.sessionId()).ifPresent(grant -> signIn(claims, grant, token));
            }
        } catch (ApiException e) {
            SecurityContextHolder.clearContext();
        }
    }

    private static void signIn(TokenClaims claims, AccountGrant grant, String token) {
        List<GrantedAuthority> authorities = new ArrayList<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_" + grant.role().name()));
        grant.permissions().forEach(permission -> authorities.add(new SimpleGrantedAuthority(permission.name())));
        AuthenticatedUser principal = new AuthenticatedUser(claims.userId(), grant.role(), claims.sessionId());
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken(principal, token, authorities));
        SecurityContextHolder.setContext(context);
    }
}
