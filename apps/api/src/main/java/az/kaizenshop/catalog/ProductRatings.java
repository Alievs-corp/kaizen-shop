package az.kaizenshop.catalog;

import az.kaizenshop.common.ApiException;
import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductRatings {

    private final ProductRepository products;

    public ProductRatings(ProductRepository products) {
        this.products = products;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void lock(UUID productId) {
        products.lockById(productId).orElseThrow(() -> ApiException.notFound("Product not found"));
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void replace(UUID productId, BigDecimal rating, int ratingCount) {
        products.updateRating(productId, rating, ratingCount);
    }
}
