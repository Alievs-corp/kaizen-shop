# Kaizen Shop architecture

## 1. Product

An anime merchandise store and community platform. Shoppers browse a catalogue organised by category and anime universe, order for delivery or branch pickup, earn and spend bonuses, open Mystery Boxes, vote for products on the wishlist, review purchases and join Kaizen Activity events. Third-party sellers list products and the store takes a commission. Staff run everything from the admin panel.

| Path | Surface | Stack |
|---|---|---|
| `apps/web` | Storefront and admin panel (`/admin`) | Next.js, React, TypeScript, Tailwind CSS, next-intl, shadcn/ui, RTK Query, Motion |
| `apps/api` | REST API under `/api/v1` | Java 21, Spring Boot, Gradle, PostgreSQL, Redis, Liquibase |

The API is the single source of truth. The web app never talks to the database. A future mobile app or another Kaizen service consumes the same API.

## 2. Roles

| Role | Can |
|---|---|
| `CUSTOMER` | Browse, order, review, manage own account |
| `SELLER` | Manage own products, stock, orders and payouts, scoped to the seller |
| `STAFF` | Admin panel, limited to granted permissions |
| `ADMIN` | Everything, including sellers, commissions, content and settings |

## 3. Modules

Each module is a package in the API and, when it has UI, a folder in the web app. New features are added as new modules without rewriting existing ones.

| Module | Owns |
|---|---|
| `auth`, `user` | Email and password sign-in, phone OTP for staff, sessions, roles, profile, addresses |
| `catalog` | Categories, anime universes, products, images, search, filters |
| `cart` | Server-side pricing of a cart, promo and bonus application |
| `order`, `payment`, `delivery` | Checkout, order lifecycle, Payriff, delivery and branch pickup |
| `loyalty` | Bonus ledger, levels, earning rules, personal offers |
| `promotion` | Campaigns, promo codes, discounts, gift certificates, referrals |
| `mysterybox` | Box types, contents, limited series |
| `wishlist` | Favourites, product requests, votes, availability alerts |
| `review` | Product and store reviews, moderation, replies |
| `activity` | Events, registrations, giveaways, bonus quests, news |
| `seller` | Third-party sellers, commission, payouts, statistics |
| `support` | FAQ assistant, chat with staff, contact requests |
| `notification` | SMS, in-app and broadcast messages |
| `branch`, `settings` | Branches with map coordinates, store contacts and socials |
| `analytics` | Sales, customers, promo and wishlist reports, export |
| `audit` | Who changed what |

## 4. Conventions

- IDs are UUID strings. Timestamps are UTC ISO-8601
- Money is a decimal string with two digits (`"49.90"`), currency `AZN`
- Localised content is stored as `{ "az": "", "ru": "", "en": "" }`. Public endpoints return one string chosen by `Accept-Language`, falling back to `az`. Admin endpoints return and accept all three
- Envelope: `{ "success": true, "message": "OK", "data": ... }`. Validation errors put `{ field: message }` in `data`
- Pages: `{ "content": [], "page": 0, "size": 24, "totalElements": 0, "totalPages": 0 }`
- Accent names used by categories and universes: `cobalt`, `sakura`, `sun`, `mint`

## 5. Foundation endpoints

Public:

| Method and path | Data |
|---|---|
| `GET /categories` | `[{ id, parentId, slug, name, imageUrl, accent, productCount, sortOrder }]` active only |
| `GET /franchises` | `[{ id, slug, name, accent, productCount }]` |
| `GET /products` | page of `ProductSummary`. Query: `q`, `category`, `franchise` (slugs), `minPrice`, `maxPrice`, `inStock`, `isNew`, `ids` (at most 100, comma separated), `sort` (`newest`, `popular`, `price_asc`, `price_desc`), `page`, `size` |
| `GET /search/suggestions?q=` | `{ products: [ProductSummary], categories: [{ id, slug, name }], franchises: [{ id, slug, name }] }`, at most 6, 3 and 3. Empty below two characters |
| `GET /products/{slug}` | `ProductDetail` |
| `GET /products/{slug}/similar?limit=8` | `[ProductSummary]` |
| `GET /branches` | `[{ id, name, address, city, latitude, longitude, phone, openingHours }]` |
| `GET /settings` | `{ phone, email, address, instagramUrl, tiktokUrl, youtubeUrl, telegramUrl, whatsappUrl }` |
| `POST /cart/quote` | body `{ items: [{ variantId, quantity }], promoCode, bonuses, certificateCode }`, the last three optional. Data `Quote`. Unknown or inactive variants are dropped, quantities are capped at stock |
| `GET /loyalty` | `{ active, earnPercent, maxSpendPercent, minSpendTotal, referrerBonus, refereeBonus, ranks: [{ rank, threshold, extraPercent }] }`. A null `threshold` means the rank cannot be reached yet |

Activity. Reads are public and texts come in the requested language; everything about one customer needs a signed-in user:

| Method and path | Data |
|---|---|
| `GET /activity/events?past=false` | page of `Event`: upcoming ones soonest first, or past ones latest first |
| `GET /activity/events/{slug}` | `{ event: Event, description }` |
| `GET`, `PUT`, `DELETE /activity/events/{slug}/registration` | signed in. `{ registered }`. `PUT` and `DELETE` can be repeated safely. `409` when the event is full, closed or cancelled, or has already started for `DELETE` |
| `GET /me/event-registrations` | signed in. Page of `{ id, event: Event, createdAt }` |
| `GET /activity/giveaways` | page of `Giveaway`, latest closing first |
| `GET /activity/giveaways/{slug}` | `{ giveaway: Giveaway, rules }` |
| `GET /activity/giveaways/{slug}/entry` | signed in. `{ entered, answer, result }`, `result` is `PENDING`, `WON` or `LOST`, null without an entry |
| `POST /activity/giveaways/{slug}/entry` | signed in. Body `{ answer }`, required for a contest. `409` for a second entry or when entries are closed |
| `GET /me/giveaway-entries` | signed in. Page of `{ id, giveaway: Giveaway, answer, result, createdAt }` |
| `GET /activity/quests` | page of `Quest`: open ones that end soonest first, then upcoming, full and closed ones |
| `GET /activity/quests/{slug}` | `{ quest: Quest, description }` |
| `GET`, `POST /activity/quests/{slug}/submission` | signed in. `{ status, answer, reward, reason, submittedAt }`, all null before the first answer. `POST` takes `{ answer }`. `status` is `PENDING`, `APPROVED` or `REJECTED`; only a rejected answer can be sent again. `409` when the quest is not `OPEN` |
| `GET /me/quest-submissions` | signed in. Page of `{ id, quest: Quest, available, submission }`, newest first. `available` is false when the team has hidden the quest, so it has no page |
| `GET /activity/news`, `GET /activity/news/{slug}` | page of `{ id, slug, title, summary, accent, imageUrl, publishedAt }`, newest first; one post is `{ post, body }` |

`Event`: `{ id, slug, kind, title, summary, place, accent, imageUrl, startsAt, endsAt, registrationClosesAt, capacity, remaining, registration }`. `kind` is `MEETUP`, `FESTIVAL` or `SCREENING`; `capacity` and `remaining` are null without a limit; `registration` is `OPEN`, `FULL`, `CLOSED` or `CANCELLED`.

`Giveaway`: `{ id, slug, kind, title, prize, accent, imageUrl, opensAt, closesAt, drawnAt, winnerCount, entryCount, phase }`. `kind` is `GIVEAWAY` or `CONTEST`; `phase` is `UPCOMING`, `OPEN`, `CLOSED` or `DRAWN`.

`Quest`: `{ id, slug, title, reward, accent, imageUrl, opensAt, closesAt, maxWinners, remaining, phase }`. `maxWinners` and `remaining` are null without a limit; `phase` is `UPCOMING`, `OPEN`, `FULL` or `CLOSED`.

`Quote`: `{ lines: [{ variantId, productId, slug, name, variantName, imageUrl, unitPrice, quantity, lineTotal, discount, campaign, availableQuantity, stockStatus }], subtotal, campaignDiscount, promo: { code, discount, problem }, bonuses: { balance, available, used }, certificate: { ending, balance, used, problem }, total, earns, currency }`. `lineTotal` and `subtotal` are before discounts, `total` is what is left to pay, `earns` is the bonus for the order. `promo` and `certificate` are null when no code was sent, `bonuses` is null for a guest. A refused code does not fail the quote: `problem` is `UNKNOWN`, `NOT_STARTED`, `EXPIRED`, `USED_UP`, `ALREADY_USED`, `BELOW_MINIMUM`, `NOTHING_TO_DISCOUNT` or `EMPTY`. Requests with a code are rate limited.

Bonuses and offers (signed in):

| Method and path | Data |
|---|---|
| `GET /me/bonuses` | `{ active, balance, spentTotal, rank, earnPercent, nextRank, toNextRank }`, `rank` is `KOHAI`, `SENPAI`, `SENSEI` or `SHOGUN` |
| `GET /me/bonuses/entries` | page of `{ id, kind, amount, balanceAfter, reference, createdAt }`, newest first. `kind` is `PURCHASE`, `PURCHASE_REFUND`, `SPEND`, `SPEND_RETURN`, `REFERRAL`, `REFERRAL_RETURN`, `QUEST`, `QUEST_RETURN` or `ADJUSTMENT` |
| `GET /me/offers` | `[{ code, discountType, discountValue, maxDiscount, minTotal, withCampaigns, endsAt }]`, promo codes made for this customer that still work |
| `GET`, `POST /me/referral` | `{ code, invited, rewarded, invitedBySomeone, referrerBonus, refereeBonus }`. `POST` takes `{ code }` of the friend who invited the customer. `409` after the first purchase or a second code |
| `GET /certificates/offer` | public. `{ amounts, validMonths, expiresAt }`. `amounts` is empty while online sale is closed; `expiresAt` is the expiry of a certificate paid for now |
| `POST /me/certificates` | body `{ requestId, amount, validMonths }`, data `{ url }` of the payment page. The same `requestId` continues the same purchase. `409` when the amount or the validity is not on offer any more or the purchase is already paid |
| `GET /me/certificates`, `GET /me/certificates/{id}` | paid purchases, newest first: `{ id, status, amount, validMonths, balance, ending, expiresAt, active, createdAt, paidAt }`. `status` is `PENDING_PAYMENT` (only by id), `PAID`, `REFUNDING` or `REFUNDED` |
| `GET /me/certificates/{id}/code` | `{ code }`, for the buyer only and while the purchase is `PAID` |

Discount rules:

- Offers apply in one order: campaign, promo code, bonuses, gift certificate. Each works on what the one before left
- Campaigns do not add up. Every line gets the running campaign that is best for it
- A promo code with `withCampaigns: false` works only on lines without a campaign discount
- Bonuses are earned on the amount left after discounts and spent bonuses. A gift certificate is a payment, so it does not reduce them. The rank before the purchase sets the rate
- One bonus is worth 1 AZN. Amounts are rounded half up to two digits, the share payable with bonuses is rounded down
- The programme earns and spends nothing until an admin switches it on. No percentage or threshold is written in code

The bonus ledger `bonus_entries` and `gift_certificate_entries` are append only: a correction is a new entry. `bonus_accounts.balance` always equals the sum of the entries and changes only under a row lock together with one of them. A refund takes back the bonuses earned on it even when they are spent already, so a balance can fall below zero; the next purchases pay it off.

A refund is split in the proportion in which the order was paid: spent bonuses return to the balance, the certificate share returns to the certificate, the rest is money, and earned bonuses are taken back in the same proportion. Parts always add up to the whole order. An order is either completed or released, never both: `order_outcomes` keeps the first answer and the other call gets `409`. Money that returns to a certificate, after a refund or a failed order, can be spent for at least 30 days: an earlier expiry date is moved.

A certificate bought online is issued once Payriff confirms the payment, with the id of its purchase. Its code is encrypted with `CERTIFICATE_SECRET`, so its buyer can open it again and staff cannot see it. Codes issued by staff are still kept only as a hash. The amount and the validity are copied to the purchase, so later changes do not touch it. A purchase is not an order: it earns no bonuses, takes no offers and is not a sale. The sale is counted when goods are bought with the certificate.

The checkout calls these with the order id as the key, and every call can be repeated safely:

| When | Call |
|---|---|
| The order is placed | `OfferSettlement.commit` with the quote. It takes the promo code, the bonuses and the certificate, or none of them |
| Payment fails, times out or the order is cancelled | `OfferSettlement.release` |
| The purchase is complete | `LoyaltyService.purchaseCompleted` with `quote.paid()`. The first one paid with more than 0.00 also rewards a referral; a certificate counts as payment |
| Goods are refunded | `OfferSettlement.refund` with the refund id and the value of the goods after discounts. It answers `{ bonuses, certificate, money }`; only `money` goes back to the card |

Orders (signed in unless marked public):

| Method and path | Data |
|---|---|
| `GET /delivery/zones` | public. `[{ id, name, fee, freeFrom }]`, active only. Without a zone the shop offers pickup only |
| `POST /orders/preview` | body `{ cart: { items, promoCode, bonuses, certificateCode }, zoneId }`, data `{ quote, deliveryFee, total }`. Prices the order without placing it; `total` is the `expectedTotal` of `POST /orders`. No `zoneId` means pickup |
| `POST /orders` | body `{ requestId, items: [{ variantId, quantity }], promoCode, bonuses, certificateCode, contactName, contactPhone, fulfilment, branchId, delivery: { zoneId, city, line, note }, expectedTotal }`, data `Order`. `fulfilment` is `PICKUP` with a `branchId` or `DELIVERY` with `delivery` |
| `GET /me/orders` | page of `{ id, number, status, fulfilment, total, itemCount, images, createdAt }`, newest first |
| `GET /me/orders/{id}` | `Order`. Somebody else's order answers `404` |
| `POST /me/orders/{id}/cancel` | `Order`. Only before payment, `409` afterwards. Can be repeated safely |
| `POST /me/orders/{id}/payment` | `{ url }`, Payriff's page for this order. An open payment gives the same address again; after a declined card there is a new one. `409` when the order is not waiting for payment, `503` when payments are not set up or Payriff does not answer |
| `POST /payments/{id}/callback` | public, `{ orderId }`. The body is ignored: the payment is read from Payriff. `503` when it cannot be read, so Payriff sends the callback again |

`Order`: `{ id, number, status, fulfilment, contactName, contactPhone, branch: { id, name, address }, delivery: { zone, city, line, note }, items: [{ id, variantId, productId, slug, name, variantName, imageUrl, unitPrice, quantity, lineTotal, discount }], subtotal, campaignDiscount, promoCode, promoDiscount, bonusesUsed, certificateUsed, deliveryFee, total, currency, reservedUntil, paidAt, createdAt, history: [{ status, at }] }`. `reservedUntil` is null once the order is not waiting for payment.

Order states: `PENDING_PAYMENT` → `PAID` → `PREPARING` → `SHIPPED` for delivery or `READY` for pickup → `COMPLETED`. An unpaid order can become `CANCELLED` or `EXPIRED`. A paid one becomes `REFUNDED` when all its goods are refunded, from any later state. An order with nothing left to pay is `PAID` at once.

Order rules:

- The server prices the order again. It answers `409` when an item is sold out or the total differs from `expectedTotal`, and `400` with the field when an offer cannot be used in full. Nothing is taken in either case
- The same `requestId` of one customer places one order. A repeat answers with the first one
- Names, prices, the branch, the zone and the fee are copied into the order, so later changes do not touch it. A promo discount is split over the lines it applied to, and the parts add up to the whole
- Placing an order takes its stock and offers in one transaction. They are given back when the customer cancels or when `app.orders.reservation` passes (30 minutes by default). One customer can hold `app.orders.max-unpaid` unpaid orders (3 by default)
- Rows are locked in one order everywhere: customer or order, variants by id, then offers
- `OrderService.markPaid` is the only way to `PAID`. It answers false when the order was already cancelled or expired, and then the payment has to be returned. `payment` does that on its own, see `docs/payments.md`
- Every change adds a row to the history and an in-app notification

Every product has at least one variant. A product without sizes or colours has a single variant whose `name` is empty. Price and stock live on the variant.

`ProductSummary`: `{ id, slug, name, category: { id, slug, name }, franchise: { id, slug, name } | null, imageUrl, price, compareAtPrice, defaultVariantId, stockStatus, isNew, rating, ratingCount }`. `price` is the default variant price. `stockStatus` covers all variants: `IN_STOCK`, `LOW_STOCK` (5 or fewer in total) or `OUT_OF_STOCK`.

`ProductDetail`: `ProductSummary` plus `{ description, images: [url], attributes: [{ name, value }], variants: [{ id, sku, name, price, compareAtPrice, stock, stockStatus }] }`.

Auth:

| Method and path | Body | Data |
|---|---|---|
| `POST /auth/register` | `{ email, password }` | `AuthResponse` of a new customer. `409` when the email is registered, `400` unless the password has 8 characters and at most 72 bytes, `429` after 20 tries an hour for an address |
| `POST /auth/login` | `{ email, password }` | `AuthResponse`. One `401` for an unknown email and a wrong password, `403` for a blocked account, `429` after 10 tries in 15 minutes for an email from one address |
| `POST /auth/otp/request` | `{ phone }` | `{ resendAfterSeconds }`. `429` during that wait, after 3 codes in 10 minutes for a phone or 20 an hour for an address. `503` when the message could not be sent |
| `POST /auth/otp/verify` | `{ phone, code }` | `AuthResponse` |
| `POST /auth/refresh` | `{ refreshToken }` | `AuthResponse`, refresh token rotates, see Sessions |
| `POST /auth/logout` | `{ refreshToken }` | none. Closes the session |
| `GET /me`, `PATCH /me` | `{ name, phone, locale }` | `User`. An empty `phone` clears it. A phone used to sign in cannot be changed |
| `GET /me/sessions` | | `[{ id, userAgent, ip, current, createdAt, lastUsedAt }]`, last used first |
| `DELETE /me/sessions/{id}` | | none. Signs one device out |
| `DELETE /me/sessions` | | none. Signs out everywhere, this device included |
| `GET`, `POST /me/addresses`, `PUT`, `DELETE /me/addresses/{id}` | `{ label, recipientName, phone, city, line, note, isDefault }` | `Address`, the body with an `id`. At most 10, `409` beyond. The first one is the default, and one always stays the default |

Accounts:

- The storefront signs in by email and password without a code. The email is not verified, and a forgotten password cannot be recovered yet. Staff and sellers sign in to the panel by phone and code
- `login_phone` is the number proven by a code and the only one that opens an account or can be made staff or a seller. `phone` is the contact number and is not unique, so typing somebody's number into a profile gives nothing
- Passwords are stored as BCrypt hashes and never logged or returned
- Placing an order fills an empty name and phone in the profile and keeps a new delivery address while there is room. Details already in the profile are not replaced

Sessions:

- Both tokens carry the session id. Every request with a token reads the session and the account again, so signing out, blocking, a new role and changed permissions work at once and not when the access token expires
- A refresh replaces the refresh token. For 30 seconds the replaced token still answers, with the token that replaced it, so several web instances can refresh together. After that, using a replaced token closes the session
- A session ends 30 days after its last refresh
- Address limits count an IPv6 `/64` network as one address. The web server passes `X-Forwarded-For`, `User-Agent` and `Accept-Language` on when a visitor signs in
- A new account takes the language of the visitor, and the code is sent in it

Favourites (signed in):

| Method and path | Data |
|---|---|
| `GET /favourites` | `[productId]`, newest first |
| `PUT`, `DELETE /favourites/{productId}` | the list after the change. Both are idempotent. `409` when the list already holds 100 |
| `POST /favourites/merge` | body `{ productIds }`, data the merged list. Unknown products and those beyond 100 are skipped |

Guests keep the list in the browser. The first page load after signing in merges it into the account; from then on the account is the source of truth. A sign-in screen that does not reload the page calls `syncFavourites()`.

Search ignores case and Azerbaijani letters: `ejdaha` finds "Əjdaha". Suggestions match names, categories, universes and SKUs; the catalogue search also reads descriptions.

Product requests, stock alerts and notifications (signed in unless marked public):

| Method and path | Data |
|---|---|
| `GET /wishlist/requests` | public. Page of approved `ProductRequest`. Query: `q`, `sort` (`votes_desc` by default, `votes_asc`, `created_desc`, `created_asc`), `page`, `size` |
| `GET /wishlist/requests/mine` | page of `ProductRequest` in every status |
| `POST /wishlist/requests` | body `{ name, link }`, `link` optional and `http(s)` only. Asking for a name that already exists votes for that request and returns it; `409` when it was declined. 5 a day per account |
| `PUT`, `DELETE /wishlist/requests/{id}/vote` | `{ voted, voteCount }`. Idempotent, one vote per account, `404` unless approved |
| `GET /stock-alerts` | `[productId]` |
| `PUT`, `DELETE /stock-alerts/{productId}` | the list after the change. Idempotent. `409` when the product is in stock |
| `GET /notifications?unread=` | page of `{ id, kind, product, title, text, order, read, createdAt }`, `kind` is `BACK_IN_STOCK`, `REQUEST_FULFILLED`, `NEWS`, `NEW_PRODUCT` or `ORDER_STATUS`. An order notification carries `order: { id, number, status }` |
| `POST /notifications/read` | none. Marks everything read |
| `GET`, `PUT /notifications/preferences` | `{ sms, inApp, newProducts }`. All off until the customer turns them on |

`ProductRequest`: `{ id, name, link, status, voteCount, voted, product, createdAt }`, `status` is `PENDING`, `APPROVED`, `REJECTED` or `FULFILLED`. `product` is a `ProductRef` or null: `{ id, slug, name, imageUrl, active }`.

An alert is sent once, when a sold out product is on sale with stock again, and is then removed. Anything that changes stock or status publishes `ProductChanged` in the same transaction.

Reviews (signed in unless marked public):

| Method and path | Data |
|---|---|
| `GET /products/{slug}/reviews`, `GET /reviews/store` | public. Page of approved `{ id, authorName, rating, text, photos: [url], verifiedPurchase, reply: { text, createdAt }, createdAt }`. `sort`: `created` or `rating`, then `_asc` or `_desc` |
| `GET /reviews/store/rating` | public. `{ rating, ratingCount }` |
| `POST /products/{slug}/reviews`, `POST /reviews/store` | body `{ rating, text, photoIds }`, data `OwnReview`. One per account for each product and for the store, `409` otherwise. 10 a day |
| `GET /reviews/mine` | page of `OwnReview` |
| `PUT`, `DELETE /reviews/{id}` | own reviews only. A changed review returns to moderation and loses its reply |
| `POST /reviews/photos` | multipart `file`, data `{ id, url }`, same limits as admin uploads. 20 a day, 5 per review |

`OwnReview`: `{ id, product, rating, text, photos: [{ id, url }], verifiedPurchase, status, reply, createdAt }`. `authorName` is the first name and an initial, or null when the account has no name. Only approved reviews count towards `rating` and `ratingCount`. `verifiedPurchase` comes from `PurchaseHistory`, which answers no until the order module implements it.

Mystery boxes:

| Method and path | Data |
|---|---|
| `GET /mystery-boxes` | public. `[MysteryBox]`, active only |
| `GET /mystery-boxes/{slug}` | public. `{ box: MysteryBox, description, possibleItems: [{ productId, slug, name, imageUrl }] }`. Possible items are the ones in stock now |
| `GET /me/mystery-boxes` | signed in. Page of `{ id, box: { id, slug, name, accent, imageUrl }, price, status, items, createdAt }`. `status` is `SOLD` or `DELIVERED`; `items` is null until delivery, then `[{ productId, name, variantName, imageUrl }]` |

`MysteryBox`: `{ id, slug, name, theme, accent, imageUrl, price, approximateValue, itemCount, seriesLimit, remaining, available }`. `theme` is an anime universe `{ id, slug, name }` or null for a mixed box. `seriesLimit` and `remaining` are null for a box that is not limited.

There is no endpoint that sells a box. Checkout calls `MysteryBoxSales` with its own reference for each box: `sell` locks the box, draws the contents, takes them from stock and counts towards the series; `cancel` gives both back when payment fails or times out; `markDelivered` lets the shopper see the contents. Repeating a call with the same reference changes nothing. An order with several boxes sells them in id order, so two orders never wait for each other.

Support (signed in unless marked public):

| Method and path | Data |
|---|---|
| `GET /support/faq` | public. `[{ id, question, answer }]`, active only |
| `POST /support/assistant` | public. Body `{ question }`, data `{ topic, faq, products, branches, contacts, handover }`. `topic` is `FAQ`, `PRODUCTS`, `BRANCHES`, `CONTACTS` or `UNKNOWN`. 30 questions in 10 minutes for an account or an address |
| `GET`, `POST /support/conversations` | page of own `{ id, status, lastMessage, lastMessageAuthor, lastMessageAt, unreadCount, createdAt }`. Body `{ text }`. 5 new ones a day |
| `GET`, `POST /support/conversations/{id}/messages` | page of `{ id, author, text, createdAt }`, newest first. `author` is `CUSTOMER` or `STAFF`. 20 messages in 10 minutes. Somebody else's conversation answers `404` |
| `POST /support/conversations/{id}/read` | body `{ messageId }`, the newest message the reader has seen |

`AssistantProvider` only chooses where to look: an FAQ entry, words to search products by, branches or contacts. `AssistantService` reads the facts itself, so a price or stock always comes from the catalogue at that moment and no provider can write one. When nothing matches, the answer is `UNKNOWN` with `handover`. The built-in provider matches words and needs no outside service.

A conversation is `OPEN` while the customer waits, `WAITING` after a staff reply and `CLOSED` when staff close it. A new customer message opens it again. Clients poll for new messages.

`AuthResponse`: `{ accessToken, refreshToken, tokenType, expiresIn, user }`. `User`: `{ id, phone, email, name, role, locale, permissions }`. `permissions` is everything for `ADMIN` and empty for customers and sellers.

Admin (`ADMIN`, or `STAFF` with the permission):

| Permission | Opens |
|---|---|
| `CATALOG` | products, categories, anime universes, image uploads |
| `MYSTERY_BOXES` | Mystery Boxes, image uploads, reading products and universes |
| `WISHLIST` | product requests, the product list |
| `REVIEWS` | reviews and replies |
| `ACTIVITY` | events, giveaways, news, quest answers, image uploads |
| `SUPPORT` | conversations, FAQ, being assigned a conversation |
| `BROADCASTS` | broadcasts |
| `BRANCHES` | branches |
| `LOYALTY` | reading bonus rules, balances and entries, campaigns, promo codes and certificates |
| `CUSTOMERS` | reading customer profiles and addresses |
| `ORDERS` | orders and their status, reading delivery zones |
| `ANALYTICS` | sales, customer, campaign and wishlist reports |

The dashboard and reading the settings are open to all staff. Managing sellers, choosing the seller of a product, changing the settings, delivery zones, quests, bonus rules, balances, campaigns, promo codes and certificates, and managing staff, are for `ADMIN` only. A new admin endpoint names its permission in `@PreAuthorize`; `AdminEndpointRulesTest` fails otherwise.

| Method and path | Data |
|---|---|
| `GET /admin/dashboard` | `{ productCount, activeProductCount, outOfStockCount, lowStockCount, categoryCount, franchiseCount, customerCount }` |
| `GET /admin/analytics/sales` | `{ from, to, step, orders, sales, averageOrder, deliveryFees, paidByCard, refundedGoods, newCustomers, returningCustomers, points: [{ date, orders, sales }] }`, both customer groups are `{ customers, orders, sales }`. `step` is `DAY` for up to 62 days and `MONTH` above |
| `GET /admin/analytics/products` | `[{ productId, name, categoryName, orders, quantity, sales }]` |
| `GET /admin/analytics/categories` | `[{ categoryId, name, products, quantity, sales }]`, by the category the product is in now |
| `GET /admin/analytics/places` | `[{ id, kind, name, orders, sales }]`, `kind` is `BRANCH` or `DELIVERY` |
| `GET /admin/analytics/campaigns` | `[{ campaignId, name, orders, quantity, discount, sales }]`, only the lines sold with the campaign. `name` is null once it is deleted |
| `GET /admin/analytics/promo-codes` | `[{ code, orders, customers, discount, sales }]` |
| `GET /admin/analytics/wishlist` | `[{ productId, name, categoryName, favourites, stockAlerts }]`, as of now |
| `GET /admin/customers` | page of `{ id, phone, email, name, status, locale, createdAt }`, customers only, newest first. Query: `q`, `status`, `sort` (`name`, `phone`, `email`, `status`, `created`), `page`, `size` |
| `GET /admin/customers/{id}` | `{ id, phone, email, name, status, locale, createdAt, addresses: [Address] }` |
| `GET /admin/staff` | page of `StaffMember`. Query: `q`, `role`, `status`, `sort` (`name`, `phone`, `role`, `status`, `created`), `page`, `size` |
| `POST /admin/staff` | body `{ phone, name, role, permissions }`, `role` is `STAFF` or `ADMIN`. Promotes the account that signs in with that phone or creates an account. `409` for a staff, seller or blocked account |
| `GET`, `PUT`, `DELETE /admin/staff/{id}` | body `{ name, role, status, permissions }`. `BLOCKED` also closes every session. `DELETE` turns the account into a customer. `409` for your own account |
| `GET /admin/sellers` | page of `AdminSeller`. Query: `q` (store name, owner's name and phone), `active`, `sort` (`name`, `created`, `products`), `page`, `size` |
| `POST /admin/sellers` | body `{ phone, name, commissionPercent }`. Turns the account that signs in with that phone into a seller or creates an account. `409` for a staff, seller or blocked account |
| `GET`, `PUT /admin/sellers/{id}` | body `{ name, active, commissionPercent }`. An inactive seller gets `403` on every seller endpoint, the products stay on sale. Without `commissionPercent` the rate of the category or the default applies |
| `GET`, `PUT /admin/commission` | `{ defaultPercent, categories: [{ categoryId, percent }] }`. `PUT` replaces all rates, `0.00` until an administrator sets one |
| `GET /admin/sellers/{id}/account` | `SellerAccount` |
| `GET /admin/sellers/{id}/entries` | page of `SellerEntry`, newest first. Query: `q` (order number), `kind`, `sort` (`created`, `amount`), `page`, `size` |
| `GET /admin/sellers/{id}/statistics` | `SellerStatistics` for `from` and `to`, the same days as in reports |
| `POST /admin/sellers/{id}/payouts` | body `{ requestId, amount, note }`, data `SellerAccount`. Records a bank transfer that was already made. `400` on `amount` above what is available, the same `requestId` counts once |
| `POST /admin/sellers/{id}/payouts/{entryId}/cancel` | data `SellerAccount`. Takes back a payout that was recorded by mistake, once |
| `GET /admin/categories` | `[{ id, parentId, slug, name: { az, ru, en }, accent, imageUrl, sortOrder, active, productCount }]` |
| `POST /admin/categories`, `PUT /admin/categories/{id}` | body `{ slug, name, parentId, accent, imageUrl, sortOrder, active }`, slug generated from the `az` name when empty |
| `DELETE /admin/categories/{id}` | `409` while it has products or children |
| `GET /admin/products` | page of `{ id, slug, name, categoryName, franchiseName, seller, price, stock, status, imageUrl, updatedAt }`. Query: `q`, `category`, `status` (`DRAFT`, `ACTIVE`, `ARCHIVED`), `sellerId`, `sort`, `page`, `size` |
| `GET /admin/products/{id}` | `AdminProduct` |
| `POST /admin/products`, `PUT /admin/products/{id}` | body and data `AdminProduct`. A `PUT` replaces images, attributes and variants: a variant without `id` is created, one that is left out is deleted. `sellerId` is optional: left out it keeps the seller, null makes the product Kaizen's own. `403` when anyone but `ADMIN` changes it |
| `PATCH /admin/products/{id}/status` | body `{ status }`. Archiving is `ARCHIVED`; products are never deleted |
| `POST /admin/products/bulk` | body `{ productIds, price: { mode, value }, stock: { mode, value } }`, data `{ productCount, variantCount }` |
| `POST /admin/media/images` | multipart `file`, data `{ id, url }` |
| `GET`, `POST /admin/franchises`, `PUT`, `DELETE /admin/franchises/{id}` | `{ id, slug, name: { az, ru, en }, accent, sortOrder, active, productCount }`. Deleting answers `409` while it has products |
| `GET`, `POST /admin/branches`, `PUT`, `DELETE /admin/branches/{id}` | `{ id, name, address, city, latitude, longitude, phone, openingHours, sortOrder, active }` |
| `GET /admin/product-requests` | page of `{ id, name, link, status, voteCount, authorName, product, createdAt }`, most wanted first. Query: `q`, `status`, `sort` (`votes`, `created`, `name`, `status`), `page`, `size` |
| `PATCH /admin/product-requests/{id}/status` | body `{ status, productId }`. `FULFILLED` needs a product on sale, tells every voter and is final |
| `GET /admin/reviews` | page of `AdminReview`. Query: `q`, `status`, `target` (`PRODUCT`, `STORE`), `rating`, `sort` (`created`, `rating`, `status`), `page`, `size` |
| `PATCH /admin/reviews/{id}/status` | body `{ status, revision }`. `409` when the author changed the review after it was read |
| `PUT`, `DELETE /admin/reviews/{id}/reply` | body `{ text }`, data `AdminReview` |


| `GET`, `POST /admin/activity/events`, `PUT`, `DELETE /admin/activity/events/{id}` | `{ id, slug, kind, title, summary, description, place, accent, imageUrl, startsAt, endsAt, registrationClosesAt, capacity, registeredCount, active, cancelled, updatedAt }`, texts in three languages. Capacity cannot go below the number registered. Deleting answers `409` while it has registrations |
| `GET /admin/activity/events/{id}/registrations` | `[Participant]` |
| `GET`, `POST /admin/activity/giveaways`, `PUT`, `DELETE /admin/activity/giveaways/{id}` | `{ id, slug, kind, title, prize, rules, accent, imageUrl, opensAt, closesAt, drawnAt, winnerCount, entryCount, active, updatedAt }`. Changing answers `409` after the draw, deleting answers `409` while it has entries |
| `GET /admin/activity/giveaways/{id}/entries` | `{ entries: [Participant], draw: { seed, entryCount, entriesDigest, actorId, createdAt, winners: [entryId] } \| null }` |
| `POST /admin/activity/giveaways/{id}/draw` | body `{ entryIds }`, used for a contest only. Data as above. `409` before entries close, without entries or after an earlier draw |
| `GET`, `POST /admin/activity/quests`, `PUT`, `DELETE /admin/activity/quests/{id}` | `{ id, slug, title, description, accent, imageUrl, reward, opensAt, closesAt, maxWinners, approvedCount, pendingCount, active, revision, updatedAt }`. Changes are for `ADMIN` only. `PUT` needs the `revision` that was read and answers `409` when somebody has saved the quest since. Deleting answers `409` once there are answers |
| `GET /admin/activity/quests/{id}/submissions` | page of `{ id, name, phone, email, answer, reward, status, revision, reason, reviewerName, reviewedAt, submittedAt }`, oldest first. Query: `q`, `status`, `sort` (`submitted`, `status`, `reward`), `page`, `size` |
| `PATCH /admin/activity/quests/{id}/submissions/{submissionId}/status` | body `{ status, revision, reason }`, a reason is required for `REJECTED`. `409` when the answer has changed since it was read, the rewards are taken, the programme is off or the answer is the reviewer's own |
| `GET`, `POST /admin/activity/news`, `PUT`, `DELETE /admin/activity/news/{id}` | `{ id, slug, title, summary, body, accent, imageUrl, publishedAt, active, updatedAt }`. A post with a future `publishedAt` appears at that time |

| `GET`, `POST /admin/faq`, `PUT`, `DELETE /admin/faq/{id}` | `{ id, question, answer, keywords, sortOrder, active, updatedAt }`, question and answer in three languages |
| `GET /admin/support/conversations` | page of `{ id, status, customer, assignee, lastMessage, lastMessageAuthor, lastMessageAt, unreadCount, createdAt }`. Query: `q`, `status`, `assignee` (`me`, `none`), `unread`, `sort` (`updated`, `created`, `status`), `page`, `size` |
| `GET /admin/support/conversations/{id}`, `GET`, `POST .../messages`, `POST .../read` | as for the customer, with the sender. The first reply assigns an unassigned conversation to its author |
| `PATCH /admin/support/conversations/{id}/status`, `PUT .../assignee` | body `{ status }` or `{ assigneeId }`, null to clear |
| `GET /admin/support/staff` | `[{ id, phone, email, name }]` who can be assigned |
| `GET /admin/broadcasts` | page of `AdminBroadcast`. Query: `q`, `status`, `channel`, `sort` (`created`, `started`, `status`, `channel`, `title`), `page`, `size` |
| `GET /admin/broadcasts/audience` | `{ sms, inApp, newProducts, smsAvailable }`, how many customers agreed to each |
| `POST /admin/broadcasts`, `GET`, `PUT`, `DELETE /admin/broadcasts/{id}` | body `{ channel, title, text }`, `channel` is `SMS` or `IN_APP`. Only a draft can be changed or deleted. An SMS has no title and 300 characters at most |
| `POST /admin/broadcasts/{id}/send`, `/cancel`, `/retry` | `AdminBroadcast`. Sending again changes nothing. `retry` repeats only messages that certainly were not sent |

| `GET /admin/product-requests` | page of `{ id, name, link, status, voteCount, authorName, product, createdAt }`, most wanted first. Query: `q`, `status`, `sort` (`votes`, `created`, `name`, `status`), `page`, `size` |
| `PATCH /admin/product-requests/{id}/status` | body `{ status, productId }`. `FULFILLED` needs a product on sale, tells every voter and is final |
| `GET /admin/reviews` | page of `AdminReview`. Query: `q`, `status`, `target` (`PRODUCT`, `STORE`), `rating`, `sort` (`created`, `rating`, `status`), `page`, `size` |
| `PATCH /admin/reviews/{id}/status` | body `{ status, revision }`. `409` when the author changed the review after it was read |
| `PUT`, `DELETE /admin/reviews/{id}/reply` | body `{ text }`, data `AdminReview` |
| `GET /admin/settings`, `PUT /admin/settings` | same shape as `GET /settings`. `PUT` is for `ADMIN` only |

`StaffMember`: `{ id, phone, name, role, status, permissions, createdAt }`, `status` is `ACTIVE` or `BLOCKED`.

`AdminSeller`: `{ id, name, slug, active, owner: { id, phone, email, name }, productCount, commissionPercent, available, createdAt, updatedAt }`. The `seller` of a product is `{ id, name }`, or null for Kaizen's own products.

`AdminReview`: `{ id, target, product, authorName, rating, text, photos: [url], verifiedPurchase, status, revision, reply, createdAt, updatedAt }`.

| `GET`, `POST /admin/mystery-boxes`, `PUT`, `DELETE /admin/mystery-boxes/{id}` | `AdminMysteryBox`. Deleting answers `409` once a box was sold |
| `GET /admin/settings`, `PUT /admin/settings` | same shape as `GET /settings`. `PUT` is for `ADMIN` only |
| `GET /admin/orders` | page of `{ id, number, status, fulfilment, contactName, contactPhone, place, itemCount, total, createdAt }`, newest first. Query: `q` (number, name, phone), `status`, `fulfilment`, `branchId`, `userId`, `from`, `to`, `sort` (`number`, `total`, `status`, `name`, `created`), `page`, `size` |
| `GET /admin/orders/{id}` | `{ order: Order, userId, next, steps: [{ status, actorId, actorName, note, at }] }`. `next` lists the statuses staff can set now |
| `PATCH /admin/orders/{id}/status` | body `{ status, note }`. `409` for a step the order cannot take, `400` for a status set by the payment |
| `GET /admin/orders/{id}/payments` | `OrderPayments` |
| `POST /admin/orders/{id}/refunds` | body `{ requestId, goods, delivery, items: [{ lineId, amount }], reason }`, data `OrderPayments`. `goods` is the value of goods after discounts, `delivery` a part of the fee; one of them is above zero. `items` splits `goods` over the returned lines and is required when an order with a seller's goods has more than one line left and not all of it is refunded. The same `requestId` refunds once. Read the `status` of the refund: `201` also answers a refund that Payriff refused. `409` for an unpaid order, an unfinished refund or a payment older than 30 days |
| `GET`, `POST /admin/delivery-zones`, `PUT`, `DELETE /admin/delivery-zones/{id}` | `{ id, name, fee, freeFrom, sortOrder, active, updatedAt }`. Delivery is free from a goods total of `freeFrom`. Writing is for `ADMIN` only |
| `GET`, `PUT /admin/loyalty/rules` | same shape as `GET /loyalty`. `PUT` is for `ADMIN` only |
| `GET /admin/loyalty/accounts` | page of `{ userId, name, phone, email, balance, spentTotal, rank, updatedAt }`. Query: `q`, `sort` (`balance`, `spent`, `updated`), `page`, `size` |
| `GET /admin/loyalty/accounts/{userId}/entries` | page of ledger entries with `purchaseAmount`, `note` and `actorName` |
| `POST /admin/loyalty/accounts/{userId}/adjustments` | `ADMIN` only. Body `{ requestId, amount, note }`, a negative amount takes bonuses away. The same `requestId` counts once |
| `GET`, `POST /admin/campaigns`, `PUT`, `DELETE /admin/campaigns/{id}` | `{ id, name, discountType, discountValue, scope, targetIds, startsAt, endsAt, active }`. `discountType` is `PERCENT` or `AMOUNT` for each item, `scope` is `ALL`, `CATEGORY` with its subcategories, `FRANCHISE` or `PRODUCT`. Changes are for `ADMIN` only |
| `GET`, `POST /admin/promo-codes`, `PUT`, `DELETE /admin/promo-codes/{id}` | page of `{ id, code, note, userId, customer, discountType, discountValue, maxDiscount, minTotal, withCampaigns, startsAt, endsAt, maxUses, maxUsesPerUser, usedCount, active, createdAt }`. `userId` makes it a personal discount. Query: `q`, `active`, `personal`, `sort` (`created`, `code`, `used`, `ends`), `page`, `size`. Changes are for `ADMIN` only. Deleting a used code answers `409` |
| `GET`, `POST /admin/certificates` | page of `{ id, ending, amount, balance, expiresAt, active, note, purchased, createdAt }`. Query: `q`, `active`, `purchased`, `sort` (`created`, `amount`, `balance`, `expires`), `page`, `size`. `POST` is for `ADMIN` only, takes `{ requestId, amount, expiresAt, note }` and answers `{ code, certificate }`. The code is shown this once; only its hash is stored |
| `GET`, `PUT /admin/certificate-sales` | `{ amounts, validMonths }`, at most 12 amounts from 1 AZN and 1 to 60 months. No amounts means the sale is closed. The answer also has `ready`, false while `CERTIFICATE_SECRET` is not set. `PUT` is for `ADMIN` only |
| `GET /admin/certificates/{id}/purchase` | null for a certificate issued by staff, else `{ status, buyerId, buyerName, buyerPhone, buyerEmail, paidAt, refundableUntil, refundable, refunds }` |
| `POST /admin/certificates/{id}/refund` | body `{ requestId, reason }`, data as above. Needs both `LOYALTY` and `ORDERS`. The same `requestId` refunds once. `409` for a certificate that was used, is switched off or was paid for more than 30 days ago |
| `GET /admin/certificates/{id}/entries`, `PATCH .../status` | what was paid with it and returned; body `{ active }`, `ADMIN` only, `409` once its money goes back to the card |

Reports take `from` and `to` as days in Baku time, both included, the last 30 days by default and 366 at most. They count orders by the day they were paid. `sales` is the price of goods after campaign and promo discounts, without delivery and before bonuses and certificates, so the same amount adds up over days, products, categories and places. A refund does not change the sale; `refundedGoods` shows it on the day it was made. `certificates: { count, amount, refunded }` shows online certificate purchases apart from the sales. A customer is new when the first paid order is in the period.

`OrderPayments`: `{ payments: [{ id, status, amount, reference, createdAt, paidAt }], refunds: [{ id, requestId, paymentId, kind, status, goods, delivery, money, bonuses, certificate, reason, problem, actorId, actorName, createdAt }], refundable: { open, goods, delivery, until, items: [{ lineId, name, variantName, left }] } }`, newest first. A payment is `STARTING`, `PENDING`, `PAID`, `FAILED`, `RETURNED` (it came for an order that no longer needed it) or `REVIEW` (the amount or state does not match, a person has to look in the Payriff cabinet). A refund is `PENDING`, `SENDING` (not confirmed yet), `DONE` or `FAILED` with a `problem`; `kind` is `STAFF` or `UNUSED_PAYMENT`. `refundable` holds what is left, and `open` is false when a refund would be refused. Its `items` are empty for an order without a seller's goods.

`AdminMysteryBox`: `{ id, slug, name, description, franchiseId, accent, imageUrl, price, approximateValue, itemCount, seriesLimit, soldCount, sortOrder, active, availableItems, pool: [{ variant, weight }], updatedAt }`. The request body leaves out the counts and sends the pool as `[{ variantId, weight }]`. A box holds `itemCount` different items drawn from pool variants that are on sale and in stock; an item with weight 10 is ten times as likely to be drawn as one with weight 1. An active box needs a pool at least as large as its item count, and a series limit cannot go below the number sold.

`AdminBroadcast`: `{ id, kind, channel, status, title, text, product, deliveries: { total, pending, sent, skipped, failed, unconfirmed }, createdAt, startedAt, finishedAt }`, `status` is `DRAFT`, `SENDING`, `SENT` or `CANCELLED`.

Broadcast rules:

- Sending writes one delivery row for each customer who agreed, unique by broadcast and customer. A background worker claims each row with one atomic update, so a retry or a second API instance cannot send it again
- Consent and the account status are read again just before each message. Whoever opted out in between is skipped
- An SMS without a clear answer from the provider becomes `unconfirmed` and is never repeated automatically. A message that certainly was not sent is tried up to three times
- When a product marked as new first leaves `DRAFT` for `ACTIVE`, one in-app `NEW_PRODUCT` broadcast goes to those who asked for new products

`AdminProduct`: `{ id, slug, name, description, categoryId, franchiseId, status, isNew, images: [url], attributes: [{ name, value }], variants: [{ id, sku, name, price, compareAtPrice, stock, active }], updatedAt }`, every text in three languages.

`Participant`: `{ id, name, phone, email, answer, won, createdAt }`.

Quest rules: staff decide whether an answer completes the quest. Approving writes one `QUEST` entry to the bonus ledger, with the reward the quest had when the answer was sent. Rejecting an approved answer takes the bonus back with a `QUEST_RETURN` entry, even when it is spent already, and frees its place in the limit. Every decision and every new answer raises `revision`, so two reviewers cannot act on the same version. All decisions go to the audit log.

A giveaway draw is random and can be repeated by anyone who has the record: for every entry take the SHA-256 of `seed:entryId` in hexadecimal, sort ascending, and the first `winnerCount` entries win. `entriesDigest` is the SHA-256 of all entry ids, sorted and joined with line feeds, so a missing or added entry shows. The seed is created at the moment of the draw. In a contest staff choose the winners and there is no seed. Both are drawn once, stored in `giveaway_draws` and written to the audit log.

Product rules: prices are at least `0.01`; `compareAtPrice` is higher than `price`; SKUs are unique and generated from the slug when empty; when there are several variants each has an `az` name; an `ACTIVE` product has at least one active variant. Errors name the field, for example `variants[1].sku`. A `PUT` that changes the stock of a variant also sends `previousStock`, the number the form was opened with. When orders have changed it meanwhile the answer is `400` for `variants[1].stock`; stock that the form did not touch is left alone.

`sort` on `GET /admin/products` is a column and a direction: `name`, `category`, `franchise`, `price`, `stock`, `status` or `updated`, then `_asc` or `_desc`. Anything else means newest first.

A bulk update changes every variant of up to 100 products, or nothing at all. Price modes: `SET`, `INCREASE_PERCENT`, `DECREASE_PERCENT`, rounded half up to two digits. Stock modes: `SET`, `ADD`, where `ADD` takes a negative number to subtract. An old price that is no longer higher than the new price is cleared.

Uploads accept JPEG, PNG and WebP up to 8 MB and 24 megapixels; the type is read from the content, not from the name. The API stores `images/{id}/320.webp`, `640.webp` and `1280.webp`, never enlarging the original, and returns the address of the largest. Clients swap the file name for the width they need. Wrong types answer `415`, oversized files `413`, damaged files `400`, and `503` means no bucket is configured.

Seller area, for `SELLER` accounts whose seller is active, everyone else gets `403`. A seller works with their own records only, and a record of another seller answers `404` like one that does not exist.

| Method and path | Data |
|---|---|
| `GET /seller/me` | `{ id, name, slug }` |
| `GET /seller/products` | page of `{ id, name, slug, status, price, stock, image, updatedAt }`. Query: `q`, `status`, `stock` (`IN_STOCK`, `LOW_STOCK`, `OUT_OF_STOCK`), `sort`, `page`, `size` |
| `GET /seller/products/{id}` | `SellerProduct`, which is `AdminProduct` without the seller and the fields only staff use |
| `POST /seller/products`, `PUT /seller/products/{id}` | body as for `AdminProduct` without `slug`, `status`, `isNew` and `sellerId`. A new product is a `DRAFT`. A `PUT` keeps these four fields |
| `PATCH /seller/products/{id}/stock` | body `{ variants: [{ id, stock, previousStock }] }`, data `SellerProduct`. With `previousStock`, `400` on `variants[i].stock` when the stock has changed since it was read |
| `POST /seller/media/images` | multipart `file`, data `{ id, url }` |
| `GET /seller/orders` | page of `{ orderNumber, orderedAt, status, fulfilment, items: [{ lineId, name, variantName, image, quantity }] }`, newest first. Query: `q` (number), `status`, `from`, `to`, `page`, `size` |
| `GET /seller/account`, `/seller/entries`, `/seller/statistics` | the seller's own `SellerAccount`, `SellerEntry` page and `SellerStatistics`, with the same query as for administrators |

`SellerAccount`: `{ goods, commission, earned, pending, available, paidOut }`. `SellerEntry`: `{ id, kind, amount, goods, commission, orderNumber, note, cancelled, createdAt }`, `kind` is `SALE`, `REFUND`, `PAYOUT` or `PAYOUT_CANCELLED`. `SellerStatistics`: `{ from, to, orders, items, goods, returned, commission, earned, products: [{ productId, name, items, goods, returned }] }`, by the day an order was paid; a refund counts on the day of its sale.

- Only Kaizen staff publish a product. A seller sees its status but cannot change it
- Orders appear once they are paid, with the seller's own lines only. A seller never gets the customer's name, phone or address, or the order total
- An order line keeps the seller it was sold for, so moving a product to another seller does not move its past sales

Commission and payouts:

- The rate is the seller's own, else that of the product's category or the nearest parent with a rate, else the default. It is copied to the order line at checkout and never changes afterwards
- It is taken from the price after campaign and promo discounts. Bonuses and gift certificates are Kaizen's cost and the delivery fee is Kaizen's, so neither changes a seller's share
- A paid order adds one `seller_sales` row per seller line. The money is `pending` until the order is `COMPLETED` and the refund window has passed since the payment, then it is `available`
- A refund takes back the seller's share and the commission in the same proportion, so a full refund leaves nothing of either
- `seller_entries` is append only and its sum equals `earned` minus `paidOut`. A payout holds a lock on the seller, so payouts at the same time cannot exceed the balance
- Orders paid before the ledger existed are not in it. One placed before and paid after is recorded with a rate of 0%

## 6. Sessions in the web app

The browser never holds a token. Next.js route handlers under `/api/session` call the API and keep the access and refresh tokens in httpOnly, `SameSite=Lax` cookies. `/api/backend/*` forwards authenticated requests to the API, refreshing once on `401`. Server components call the API directly through `API_URL`. `GET /api/session` refreshes the session when only the refresh cookie is left.

A storefront action that needs an account calls `askToSignIn(action)` from `components/store/session-store.ts`. `SignInDialog` asks for an email and a password, to sign in or to register, and the action runs once the shopper is signed in. A page that uses it renders the dialog.

What the signed-in shopper has done on a page, such as a registration or an entry, is read with `useOwnStatus`. A `401` there or in `usePages` ends the session in the store, so the page asks to sign in instead of showing an error.

Event times are shown in Baku time through `useMoments`, which takes month and weekday names from the message files, because browsers do not agree on Azerbaijani ones. `eventStage` in `apps/web/src/lib/activity.ts` decides what an event page offers.

Votes go through `createVoteStore` in `apps/web/src/lib/votes.ts`: the screen changes first, requests for one item go out one at a time, the last wish wins, and a failed request puts the last confirmed vote back.

The browser never holds a token. Next.js route handlers under `/api/session` call the API and keep the access and refresh tokens in httpOnly, `SameSite=Lax` cookies. `/api/backend/*` forwards authenticated requests to the API, refreshing once on `401`. It passes `X-Forwarded-For` on, so limits for guests count the visitor and not the web server. Server components call the API directly through `API_URL`.

The cart page prices through `/api/backend/cart/quote`, so a signed-in shopper is quoted with their own balance, rank and personal codes. The promo code, the bonus amount and the certificate code live in `sessionStorage` beside the cart (`useCartOffers`), because a certificate code is worth money and must not stay on a shared device. They are stored with the id of their owner, and after a reload only the same person, or somebody who entered them as a guest and then signed in, gets them back. The checkout reads the same values.

`/checkout` has three steps: contact, pickup or delivery, payment. Every amount on it comes from `POST /orders/preview`, and the shown `total` goes back as `expectedTotal`, so a changed price is refused instead of charged. The `requestId` stays the same while the order does, so a repeated click or a lost answer places one order. Payriff returns the shopper to `/checkout/result`, which reads the order again until the payment is settled.

## 7. Search engines and link previews

- Page metadata comes from `pageMetadata` in `apps/web/src/lib/seo.ts`: title, description, canonical address, `hreflang` for `az`, `ru`, `en` and `x-default`, and the preview image. Every public page uses it
- `NEXT_PUBLIC_SITE_URL` is the origin of every absolute address and is fixed at build time
- `/sitemap.xml` lists the home page, catalogue, wishlist, categories and anime universes that have products, products, branches and contact, in all three languages. It answers `500` when the API is down, so a search engine keeps the previous copy

- `/sitemap.xml` lists the home page, catalogue, categories and anime universes that have products, products, Mystery Boxes, branches and contact, in all three languages. It answers `500` when the API is down, so a search engine keeps the previous copy

- `/sitemap.xml` lists the home page, catalogue, wishlist, activity with its events, giveaways, quests and news, categories and anime universes that have products, products, branches and contact, in all three languages. It answers `500` when the API is down, so a search engine keeps the previous copy
- The catalogue address without search, sorting and stock is the canonical one. Search results, the cart and the account are not indexed

- `/sitemap.xml` lists the home page, catalogue, categories and anime universes that have products, products, branches, contact and support, in all three languages. It answers `500` when the API is down, so a search engine keeps the previous copy
- The catalogue address without search, sorting and stock is the canonical one. Search results, the cart, the account and notifications are not indexed
- Preview images are `apps/web/public/brand/social-<locale>.webp`, 1200x630. A product uses its own picture

## 8. Integrations

| Need | Plan |
|---|---|
| SMS | `OtpSender` and `SmsSender` interfaces; a logging sender locally, Brevo in production. Both use Brevo when `BREVO_API_KEY` and `BREVO_SMS_SENDER` are set; without them sign-in codes and SMS broadcasts answer `503` outside the local profile |
| Payments | Payriff Gateway API v3 behind `PaymentProvider`; an emulator for development, see `docs/payments.md` |
| Media | S3-compatible bucket behind `MediaStorage`, uploaded through the API, WebP variants; `adobe/s3mock` in `compose.yaml` for development |
| Maps | Leaflet with OpenStreetMap tiles |
| AI chat | Provider-agnostic `AssistantProvider`, grounded in the store FAQ and catalogue; the built-in one matches words and needs no service |
| Hosting | Docker images for `web` and `api`, PostgreSQL and Redis, Coolify, scheduled database backups |
