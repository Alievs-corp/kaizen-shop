package az.kaizenshop.catalog.admin;

import az.kaizenshop.catalog.Franchise;
import az.kaizenshop.common.LocalizedText;
import java.util.UUID;

public record AdminFranchise(
        UUID id, String slug, LocalizedText name, String accent, int sortOrder, boolean active, long productCount) {

    static AdminFranchise from(Franchise franchise, long productCount) {
        return new AdminFranchise(
                franchise.getId(),
                franchise.getSlug(),
                franchise.getName(),
                franchise.getAccent(),
                franchise.getSortOrder(),
                franchise.isActive(),
                productCount);
    }
}
