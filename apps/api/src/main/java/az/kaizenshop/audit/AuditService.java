package az.kaizenshop.audit;

import az.kaizenshop.security.CurrentUser;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import tools.jackson.databind.ObjectMapper;

@Service
public class AuditService {

    private final AuditLogRepository logs;
    private final ObjectMapper mapper;

    public AuditService(AuditLogRepository logs, ObjectMapper mapper) {
        this.logs = logs;
        this.mapper = mapper;
    }

    @Transactional
    public void record(String action, String entity, UUID entityId, Object before, Object after) {
        AuditLog log = new AuditLog();
        CurrentUser.find().ifPresent(actor -> {
            log.setActorId(actor.id());
            log.setActorRole(actor.role().name());
        });
        log.setAction(action);
        log.setEntity(entity);
        log.setEntityId(entityId);
        log.setBeforeJson(toJson(before));
        log.setAfterJson(toJson(after));
        log.setIp(clientIp());
        logs.save(log);
    }

    private String toJson(Object value) {
        return value == null ? null : mapper.writeValueAsString(value);
    }

    private String clientIp() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            return attributes.getRequest().getRemoteAddr();
        }
        return null;
    }
}
