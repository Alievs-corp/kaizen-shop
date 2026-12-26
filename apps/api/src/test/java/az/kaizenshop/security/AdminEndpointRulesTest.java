package az.kaizenshop.security;

import static org.assertj.core.api.Assertions.assertThat;

import az.kaizenshop.support.ApiTest;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

class AdminEndpointRulesTest extends ApiTest {

    private static final Set<String> OPEN_TO_EVERY_STAFF_MEMBER = Set.of("/admin/dashboard", "/admin/settings");
    private static final Pattern QUOTED = Pattern.compile("'([A-Z_]+)'");

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping mappings;

    @Test
    void everyAdminEndpointNamesAKnownPermissionOrIsForAdmins() {
        List<String> known = Arrays.stream(Permission.values()).map(Enum::name).toList();
        Set<String> used = new TreeSet<>();
        mappings.getHandlerMethods().forEach((mapping, handler) -> mapping.getPatternValues().stream()
                .filter(path -> path.startsWith("/admin"))
                .forEach(path -> {
                    String rule = rule(handler);
                    if (rule.equals("hasRole('ADMIN')") || OPEN_TO_EVERY_STAFF_MEMBER.contains(path)) {
                        return;
                    }
                    assertThat(rule).as(path).startsWith("has").contains("Authority(");
                    List<String> names = QUOTED.matcher(rule).results().map(match -> match.group(1)).toList();
                    assertThat(names).as(path).isNotEmpty().isSubsetOf(known);
                    used.addAll(names);
                }));

        assertThat(used).containsExactlyInAnyOrderElementsOf(known);
    }

    private static String rule(HandlerMethod handler) {
        PreAuthorize own = AnnotatedElementUtils.findMergedAnnotation(handler.getMethod(), PreAuthorize.class);
        PreAuthorize rule = own != null
                ? own
                : AnnotatedElementUtils.findMergedAnnotation(handler.getBeanType(), PreAuthorize.class);
        assertThat(rule).as(handler.toString()).isNotNull();
        return rule.value();
    }
}
