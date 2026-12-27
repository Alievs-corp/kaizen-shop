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

## How it works

1. `POST /me/orders/{id}/payment` saves an attempt with its own RRN, opens a Payriff order and answers the address of the payment page. An order has at most one open attempt
2. Payriff calls `SITE_URL/api/payments/callback/{payment id}`. The web route drops the body and asks the API to check that payment. A browser goes on to `/checkout/result?order={order id}`; without `order` when the payment could not be checked
3. The API reads the payment from Payriff. An approved payment with the right amount and currency makes the order `PAID`, once. Any other amount becomes `REVIEW` and the order stays as it is
4. `PaymentWorker` reads unfinished payments again: every minute at first, then less often, and stops after 24 hours. A callback still works after that

A gift certificate is paid for in the same way. `POST /me/certificates` opens the page, the browser goes on to `/checkout/result?certificate={purchase id}`, and an approved payment issues the certificate once.

A payment that arrives for a cancelled, expired or already paid order is returned to the card without anybody asking.

No call to Payriff runs inside a database transaction. The state is saved before and after it, under a lock on the order.

## Settings

| Variable | Notes |
|---|---|
| `PAYRIFF_SECRET_KEY` | Without it the payment endpoint answers `503`. The `local` profile uses the emulator's key |
| `PAYRIFF_BASE_URL` | Defaults to `https://api.payriff.com/api/v3`, in the `local` profile to the emulator |
| `SITE_URL` | Public address of the web app, used for the callback |

## Test against the emulator

With the emulator running:

```bash
PAYRIFF_EMULATOR_URL=http://localhost:4010 ./gradlew test --tests '*PayriffEmulatorTest'
```

These tests reset the emulator. Without the variable they are left out; CI always runs them.

## Refunds

A payment can be refunded for 30 days, and the commission is not returned. A later attempt answers HTTP 400 with code `01000`. The admin panel says so instead of offering a refund that will fail.

- Staff name the value of the goods and, separately, a part of the delivery fee. Bonuses and a gift certificate get their share back, the rest goes to the card
- When all goods are refunded the order becomes `REFUNDED`. Its items return to stock if they had not been shipped or handed over. A partial refund never changes the stock
- When an order has a seller's goods, staff choose the returned items, because the seller's share and the commission shrink with them
- An order has one unfinished refund at a time. Bonuses and stock change only after Payriff confirms
- When Payriff does not answer, the refund stays `SENDING` and is never sent again blindly. The worker reads the payment and decides. Payriff's SDK does not document a refunded amount, so without one a second partial refund cannot be told from the first: it stays `SENDING` and has to be checked in the Payriff cabinet
- A gift certificate bought online is refunded as a whole, and only while nothing is spent from it. It is switched off before the request goes to Payriff, so it cannot be spent meanwhile. If Payriff refuses, it works again; while Payriff has not confirmed, it stays off

## Seller payouts

The system sends no money to sellers. An administrator makes the bank transfer and then records it on the seller's account page. Payriff also has a payout API, but it carries full card numbers and FIN codes, so it is not used.
