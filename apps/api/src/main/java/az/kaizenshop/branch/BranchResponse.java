package az.kaizenshop.branch;

import java.util.UUID;

public record BranchResponse(
        UUID id,
        String name,
        String address,
        String city,
        double latitude,
        double longitude,
        String phone,
        String openingHours) {

    static BranchResponse from(Branch branch) {
        return new BranchResponse(
                branch.getId(),
                branch.getName(),
                branch.getAddress(),
                branch.getCity(),
                branch.getLatitude().doubleValue(),
                branch.getLongitude().doubleValue(),
                branch.getPhone(),
                branch.getOpeningHours());
    }
}
