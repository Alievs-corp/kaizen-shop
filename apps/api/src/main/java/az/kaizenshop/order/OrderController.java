package az.kaizenshop.order;

import az.kaizenshop.cart.OfferCodeGuard;
import az.kaizenshop.common.ApiResponse;
import az.kaizenshop.common.PageResponse;
import az.kaizenshop.order.OrderDtos.OrderDetail;
import az.kaizenshop.order.OrderDtos.OrderPreview;
import az.kaizenshop.order.OrderDtos.OrderRow;
import az.kaizenshop.order.OrderDtos.PlaceOrder;
import az.kaizenshop.order.OrderDtos.PreviewRequest;
import az.kaizenshop.security.CurrentUser;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@SecurityRequirement(name = "bearerAuth")
public class OrderController {

    private final CheckoutService checkout;
    private final OrderService orders;
    private final OfferCodeGuard codes;

    public OrderController(CheckoutService checkout, OrderService orders, OfferCodeGuard codes) {
        this.checkout = checkout;
        this.orders = orders;
        this.codes = codes;
    }

    @PostMapping("/orders/preview")
    public ApiResponse<OrderPreview> preview(@Valid @RequestBody PreviewRequest request) {
        UUID userId = CurrentUser.id();
        codes.check(request.cart().offers(), userId.toString());
        return ApiResponse.ok(checkout.preview(userId, request));
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<OrderDetail> place(@Valid @RequestBody PlaceOrder request) {
        UUID userId = CurrentUser.id();
        codes.check(request.offers(), userId.toString());
        return ApiResponse.ok(orders.get(userId, checkout.place(userId, request)));
    }

    @GetMapping("/me/orders")
    public ApiResponse<PageResponse<OrderRow>> list(
            @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return ApiResponse.ok(orders.list(CurrentUser.id(), page, size));
    }

    @GetMapping("/me/orders/{id}")
    public ApiResponse<OrderDetail> get(@PathVariable UUID id) {
        return ApiResponse.ok(orders.get(CurrentUser.id(), id));
    }

    @PostMapping("/me/orders/{id}/cancel")
    public ApiResponse<OrderDetail> cancel(@PathVariable UUID id) {
        return ApiResponse.ok(orders.cancel(CurrentUser.id(), id));
    }
}
