package az.kaizenshop.review;

import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class EmptyPurchaseHistory implements PurchaseHistory {

    @Override
    public boolean hasBought(UUID userId, UUID productId) {
        return false;
    }

    @Override
    public boolean hasBoughtAnything(UUID userId) {
        return false;
    }
}
