package az.kaizenshop.cart;

import az.kaizenshop.cart.CartDtos.Offers;
import az.kaizenshop.cart.CartDtos.Quote;
import az.kaizenshop.cart.CartDtos.QuoteRequest;
import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.security.AuthenticatedUser;
import az.kaizenshop.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/cart")
public class CartController {

    private final QuoteService quotes;
    private final OfferCodeGuard codes;

    public CartController(QuoteService quotes, OfferCodeGuard codes) {
        this.quotes = quotes;
        this.codes = codes;
    }

    @PostMapping("/quote")
    public ApiResponse<Quote> quote(@Valid @RequestBody QuoteRequest request, HttpServletRequest http) {
        UUID userId = CurrentUser.find().map(AuthenticatedUser::id).orElse(null);
        Offers offers = request.offers();
        codes.check(offers, userId == null ? http.getRemoteAddr() : userId.toString());
        return ApiResponse.ok(quotes.quote(request.items(), offers, userId));
    }
}
