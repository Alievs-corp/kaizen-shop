package az.kaizenshop.cart;

import az.kaizenshop.cart.CartDtos.Offers;
import az.kaizenshop.common.RateLimiter;
import java.time.Duration;
import org.springframework.stereotype.Component;

@Component
public class OfferCodeGuard {

    private static final int MAX_CODE_CHECKS = 60;
    private static final Duration CODE_WINDOW = Duration.ofMinutes(10);

    private final RateLimiter rateLimiter;

    public OfferCodeGuard(RateLimiter rateLimiter) {
        this.rateLimiter = rateLimiter;
    }

    public void check(Offers offers, String visitor) {
        if (offers.hasCode()) {
            rateLimiter.check("offer-code:" + visitor, MAX_CODE_CHECKS, CODE_WINDOW);
        }
    }
}
