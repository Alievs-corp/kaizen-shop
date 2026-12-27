package az.kaizenshop.seller;

import az.kaizenshop.catalog.ProductSellers;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.security.SellerAccess;
import az.kaizenshop.seller.SellerDtos.SellerProfile;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class SellerService implements SellerAccess, ProductSellers {

    private final SellerRepository sellers;

    public SellerService(SellerRepository sellers) {
        this.sellers = sellers;
    }

    @Override
    public boolean isActiveSeller(UUID userId) {
        return sellers.existsByOwnerIdAndStatus(userId, SellerStatus.ACTIVE);
    }

    public SellerProfile profile(UUID ownerId) {
        return SellerProfile.from(own(ownerId));
    }

    public UUID idOf(UUID ownerId) {
        return own(ownerId).getId();
    }

    @Override
    public boolean exists(UUID id) {
        return sellers.existsById(id);
    }

    @Override
    public ProductSeller ref(UUID id) {
        return id == null ? null : sellers.findById(id).map(SellerService::seller).orElse(null);
    }

    @Override
    public Map<UUID, ProductSeller> refs(Collection<UUID> ids) {
        Map<UUID, ProductSeller> found = new HashMap<>();
        sellers.findAllById(ids.stream().filter(Objects::nonNull).distinct().toList())
                .forEach(seller -> found.put(seller.getId(), seller(seller)));
        return found;
    }

    private static ProductSeller seller(Seller seller) {
        return new ProductSeller(seller.getId(), seller.getName());
    }

    private Seller own(UUID ownerId) {
        return sellers.findByOwnerIdAndStatus(ownerId, SellerStatus.ACTIVE)
                .orElseThrow(() -> ApiException.forbidden("Access denied"));
    }
}
