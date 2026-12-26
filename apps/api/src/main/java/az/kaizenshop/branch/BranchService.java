package az.kaizenshop.branch;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BranchService {

    private final BranchRepository branches;

    public BranchService(BranchRepository branches) {
        this.branches = branches;
    }

    @Transactional(readOnly = true)
    public List<BranchResponse> active() {
        return branches.findByActiveTrueOrderBySortOrderAscNameAsc().stream()
                .map(BranchResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Optional<BranchResponse> active(UUID id) {
        return branches.findById(id).filter(Branch::isActive).map(BranchResponse::from);
    }
}
