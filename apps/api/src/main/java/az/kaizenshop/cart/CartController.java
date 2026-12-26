package az.kaizenshop.cart;

import az.kaizenshop.cart.CartDtos.Offers;
import az.kaizenshop.cart.CartDtos.Quote;
import az.kaizenshop.cart.CartDtos.QuoteRequest;
import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.RateLimiter;
import az.kaizenshop.security.AuthenticatedUser;
import az.kaizenshop.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.UUID;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/cart")
public class CartController {

    private static final int MAX_CODE_CHECKS = 60;
    private static final Duration CODE_WINDOW = Duration.ofMinutes(10);

    private final QuoteService quotes;
    private final RateLimiter rateLimiter;

    public CartController(QuoteService quotes, RateLimiter rateLimiter) {
        this.quotes = quotes;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/quote")
    public ApiResponse<Quote> quote(@Valid @RequestBody QuoteRequest request, HttpServletRequest http) {
        UUID userId = CurrentUser.find().map(AuthenticatedUser::id).orElse(null);
        Offers offers = request.offers();
        if (offers.hasCode()) {
            String visitor = userId == null ? http.getRemoteAddr() : userId.toString();
            rateLimiter.check("offer-code:" + visitor, MAX_CODE_CHECKS, CODE_WINDOW);
        }
        return ApiResponse.ok(quotes.quote(request.items(), offers, userId));
    }
}
