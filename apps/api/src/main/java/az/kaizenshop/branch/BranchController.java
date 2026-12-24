package az.kaizenshop.branch;

import az.kaizenshop.common.ApiResponse;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class BranchController {

    private final BranchService branches;

    public BranchController(BranchService branches) {
        this.branches = branches;
    }

    @GetMapping("/branches")
    public ApiResponse<List<BranchResponse>> branches() {
        return ApiResponse.ok(branches.active());
    }
}
