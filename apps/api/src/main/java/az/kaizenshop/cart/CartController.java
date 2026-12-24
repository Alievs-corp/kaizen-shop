package az.kaizenshop.cart;

import az.kaizenshop.cart.CartDtos.Quote;
import az.kaizenshop.cart.CartDtos.QuoteRequest;
import az.kaizenshop.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/cart")
public class CartController {

    private final QuoteService quotes;

    public CartController(QuoteService quotes) {
        this.quotes = quotes;
    }

    @PostMapping("/quote")
    public ApiResponse<Quote> quote(@Valid @RequestBody QuoteRequest request) {
        return ApiResponse.ok(quotes.quote(request.items()));
    }
}
