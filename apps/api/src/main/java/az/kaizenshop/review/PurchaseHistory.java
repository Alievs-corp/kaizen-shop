package az.kaizenshop.review;

import java.util.UUID;

public interface PurchaseHistory {

    boolean hasBought(UUID userId, UUID productId);

    boolean hasBoughtAnything(UUID userId);
}
