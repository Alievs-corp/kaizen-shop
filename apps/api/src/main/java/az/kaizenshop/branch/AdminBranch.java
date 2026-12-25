package az.kaizenshop.branch;

import java.util.UUID;

public record AdminBranch(
        UUID id,
        String name,
        String address,
        String city,
        double latitude,
        double longitude,
        String phone,
        String openingHours,
        int sortOrder,
        boolean active) {

    static AdminBranch from(Branch branch) {
        return new AdminBranch(
                branch.getId(),
                branch.getName(),
                branch.getAddress(),
                branch.getCity(),
                branch.getLatitude().doubleValue(),
                branch.getLongitude().doubleValue(),
                branch.getPhone(),
                branch.getOpeningHours(),
                branch.getSortOrder(),
                branch.isActive());
    }
}
