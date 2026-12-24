# Payments

The provider is **Payriff**, Gateway API v3, behind the `PaymentProvider` interface.

Development and tests run against an unofficial emulator, [payriff-emulator](https://github.com/ismetcahangirov/payriff-emulator). Its README lists every endpoint, the test cards and the 3-D Secure code, and says where each behaviour comes from. Do not rely on a behaviour it marks as its own choice. The live merchant key is added at deployment (#3).

## Run the emulator

```bash
git clone https://github.com/ismetcahangirov/payriff-emulator.git
cd payriff-emulator
pnpm install
pnpm dev
```

It listens on `http://localhost:4010/api/v3`, and its README gives the secret key it accepts. Its control API can age an order, resend a callback and make a request fail, which the real sandbox cannot. Never expose it to the internet.

## Rules for the integration

- **Callbacks are not signed.** Anyone who learns the callback address can send a fake one. Treat a callback only as a hint: read the order back with `GET /orders/{orderId}` using the secret key, check the amount and currency against our order, and only then change its state
- **One address receives two kinds of request.** Payriff sends a `POST` with the order as JSON, and after 3-D Secure the shopper's browser arrives at the same `callbackUrl` with a `GET`. `redirectUrl` is ignored. Handle both, and send the browser to the result page
- **The address must be public.** The web app is the only public service, so use a web route that hands the request to the API
- **The same callback can arrive more than once, or never.** Processing is idempotent. A failed delivery is retried three times only, so a scheduled job reconciles unfinished orders
- `X-REQUEST-RRN` must be a UUID. Keep one for each payment attempt
- Amounts are exact JSON decimals: `BigDecimal` from end to end, never `double`
- The secret key goes in the `Authorization` header. It comes from the environment and is never logged
- Every answer is an envelope with a `code`; `00000` means success
- Card details are entered on Payriff's page and never reach our servers

## Refunds

A payment can be refunded for 30 days, and the commission is not returned. A later attempt answers HTTP 400 with code `01000`. The admin panel says so instead of offering a refund that will fail.

## Seller payouts

Payriff also has a payout API, which carries full card numbers and FIN codes. Whether seller payouts use it is decided with the lead in the sellers task (#15).
