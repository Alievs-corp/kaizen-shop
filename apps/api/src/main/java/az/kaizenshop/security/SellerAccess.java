package az.kaizenshop.security;

import java.util.UUID;

public interface SellerAccess {

    boolean isActiveSeller(UUID userId);
}
