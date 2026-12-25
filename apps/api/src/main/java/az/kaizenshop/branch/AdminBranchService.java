package az.kaizenshop.branch;

import az.kaizenshop.audit.AuditService;
import az.kaizenshop.common.ApiException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminBranchService {

    private static final String ENTITY = "Branch";

    private final BranchRepository branches;
    private final AuditService audit;

    public AdminBranchService(BranchRepository branches, AuditService audit) {
        this.branches = branches;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminBranch> list() {
        return branches.findAllByOrderBySortOrderAscNameAsc().stream()
                .map(AdminBranch::from)
                .toList();
    }

    @Transactional
    public AdminBranch create(AdminBranchRequest request) {
        Branch branch = new Branch();
        apply(branch, request);
        AdminBranch after = AdminBranch.from(branches.saveAndFlush(branch));
        audit.record("BRANCH_CREATE", ENTITY, after.id(), null, after);
        return after;
    }

    @Transactional
    public AdminBranch update(UUID id, AdminBranchRequest request) {
        Branch branch = find(id);
        AdminBranch before = AdminBranch.from(branch);
        apply(branch, request);
        branches.flush();
        AdminBranch after = AdminBranch.from(branch);
        audit.record("BRANCH_UPDATE", ENTITY, id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        Branch branch = find(id);
        AdminBranch before = AdminBranch.from(branch);
        branches.delete(branch);
        branches.flush();
        audit.record("BRANCH_DELETE", ENTITY, id, before, null);
    }

    private static void apply(Branch branch, AdminBranchRequest request) {
        branch.setName(request.name().trim());
        branch.setAddress(clean(request.address()));
        branch.setCity(request.city().trim());
        branch.setLatitude(request.latitude());
        branch.setLongitude(request.longitude());
        branch.setPhone(clean(request.phone()));
        branch.setOpeningHours(clean(request.openingHours()));
        if (request.sortOrder() != null) {
            branch.setSortOrder(request.sortOrder());
        }
        if (request.active() != null) {
            branch.setActive(request.active());
        }
    }

    private Branch find(UUID id) {
        return branches.findById(id).orElseThrow(() -> ApiException.notFound("Branch not found"));
    }

    private static String clean(String value) {
        return value == null ? "" : value.trim();
    }
}
