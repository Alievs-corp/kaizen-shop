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
| `auth`, `user` | Phone OTP, sessions, roles, profile, addresses |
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
| `GET /products` | page of `ProductSummary`. Query: `q`, `category`, `franchise` (slugs), `minPrice`, `maxPrice`, `inStock`, `isNew`, `sort` (`newest`, `popular`, `price_asc`, `price_desc`), `page`, `size` |
| `GET /products/{slug}` | `ProductDetail` |
| `GET /products/{slug}/similar?limit=8` | `[ProductSummary]` |
| `GET /branches` | `[{ id, name, address, city, latitude, longitude, phone, openingHours }]` |
| `GET /settings` | `{ phone, email, address, instagramUrl, tiktokUrl, youtubeUrl, telegramUrl, whatsappUrl }` |
| `POST /cart/quote` | body `{ items: [{ variantId, quantity }] }`, data `{ lines: [{ variantId, productId, slug, name, variantName, imageUrl, unitPrice, quantity, lineTotal, availableQuantity, stockStatus }], subtotal, total, currency }`. Unknown or inactive variants are dropped, quantities are capped at stock |

Every product has at least one variant. A product without sizes or colours has a single variant whose `name` is empty. Price and stock live on the variant.

`ProductSummary`: `{ id, slug, name, category: { id, slug, name }, franchise: { id, slug, name } | null, imageUrl, price, compareAtPrice, defaultVariantId, stockStatus, isNew, rating, ratingCount }`. `price` is the default variant price. `stockStatus` covers all variants: `IN_STOCK`, `LOW_STOCK` (5 or fewer in total) or `OUT_OF_STOCK`.

`ProductDetail`: `ProductSummary` plus `{ description, images: [url], attributes: [{ name, value }], variants: [{ id, sku, name, price, compareAtPrice, stock, stockStatus }] }`.

Auth:

| Method and path | Body | Data |
|---|---|---|
| `POST /auth/otp/request` | `{ phone }` | none. Rate limited |
| `POST /auth/otp/verify` | `{ phone, code }` | `AuthResponse` |
| `POST /auth/refresh` | `{ refreshToken }` | `AuthResponse`, refresh token rotates |
| `POST /auth/logout` | `{ refreshToken }` | none |
| `GET /me`, `PATCH /me` | `{ name, locale }` | `User` |

Product requests, stock alerts and notifications (signed in unless marked public):

| Method and path | Data |
|---|---|
| `GET /wishlist/requests` | public. Page of approved `ProductRequest`. Query: `q`, `sort` (`votes_desc` by default, `votes_asc`, `created_desc`, `created_asc`), `page`, `size` |
| `GET /wishlist/requests/mine` | page of `ProductRequest` in every status |
| `POST /wishlist/requests` | body `{ name, link }`, `link` optional and `http(s)` only. Asking for a name that already exists votes for that request and returns it; `409` when it was declined. 5 a day per account |
| `PUT`, `DELETE /wishlist/requests/{id}/vote` | `{ voted, voteCount }`. Idempotent, one vote per account, `404` unless approved |
| `GET /stock-alerts` | `[productId]` |
| `PUT`, `DELETE /stock-alerts/{productId}` | the list after the change. Idempotent. `409` when the product is in stock |
| `GET /notifications?unread=` | page of `{ id, kind, product, title, text, read, createdAt }`, `kind` is `BACK_IN_STOCK`, `REQUEST_FULFILLED`, `NEWS` or `NEW_PRODUCT` |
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

`AuthResponse`: `{ accessToken, refreshToken, tokenType, expiresIn, user }`. `User`: `{ id, phone, name, role, locale }`.

Admin (`STAFF` or `ADMIN`):

| Method and path | Data |
|---|---|
| `GET /admin/dashboard` | `{ productCount, activeProductCount, outOfStockCount, lowStockCount, categoryCount, franchiseCount, customerCount }` |
| `GET /admin/categories` | `[{ id, parentId, slug, name: { az, ru, en }, accent, imageUrl, sortOrder, active, productCount }]` |
| `POST /admin/categories`, `PUT /admin/categories/{id}` | body `{ slug, name, parentId, accent, imageUrl, sortOrder, active }`, slug generated from the `az` name when empty |
| `DELETE /admin/categories/{id}` | `409` while it has products or children |
| `GET /admin/products` | page of `{ id, slug, name, categoryName, franchiseName, price, stock, status, imageUrl, updatedAt }`. Query: `q`, `category`, `status` (`DRAFT`, `ACTIVE`, `ARCHIVED`), `sort`, `page`, `size` |
| `GET /admin/products/{id}` | `AdminProduct` |
| `POST /admin/products`, `PUT /admin/products/{id}` | body and data `AdminProduct`. A `PUT` replaces images, attributes and variants: a variant without `id` is created, one that is left out is deleted |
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
| `GET`, `POST /admin/faq`, `PUT`, `DELETE /admin/faq/{id}` | `{ id, question, answer, keywords, sortOrder, active, updatedAt }`, question and answer in three languages |
| `GET /admin/support/conversations` | page of `{ id, status, customer, assignee, lastMessage, lastMessageAuthor, lastMessageAt, unreadCount, createdAt }`. Query: `q`, `status`, `assignee` (`me`, `none`), `unread`, `sort` (`updated`, `created`, `status`), `page`, `size` |
| `GET /admin/support/conversations/{id}`, `GET`, `POST .../messages`, `POST .../read` | as for the customer, with the sender. The first reply assigns an unassigned conversation to its author |
| `PATCH /admin/support/conversations/{id}/status`, `PUT .../assignee` | body `{ status }` or `{ assigneeId }`, null to clear |
| `GET /admin/support/staff` | `[{ id, phone, name }]` who can be assigned |
| `GET /admin/broadcasts` | page of `AdminBroadcast`. Query: `q`, `status`, `channel`, `sort` (`created`, `started`, `status`, `channel`, `title`), `page`, `size` |
| `GET /admin/broadcasts/audience` | `{ sms, inApp, newProducts, smsAvailable }`, how many customers agreed to each |
| `POST /admin/broadcasts`, `GET`, `PUT`, `DELETE /admin/broadcasts/{id}` | body `{ channel, title, text }`, `channel` is `SMS` or `IN_APP`. Only a draft can be changed or deleted. An SMS has no title and 300 characters at most |
| `POST /admin/broadcasts/{id}/send`, `/cancel`, `/retry` | `AdminBroadcast`. Sending again changes nothing. `retry` repeats only messages that certainly were not sent |
| `GET /admin/settings`, `PUT /admin/settings` | same shape as `GET /settings`. `PUT` is for `ADMIN` only |

`AdminReview`: `{ id, target, product, authorName, rating, text, photos: [url], verifiedPurchase, status, revision, reply, createdAt, updatedAt }`.

`AdminBroadcast`: `{ id, kind, channel, status, title, text, product, deliveries: { total, pending, sent, skipped, failed, unconfirmed }, createdAt, startedAt, finishedAt }`, `status` is `DRAFT`, `SENDING`, `SENT` or `CANCELLED`.

Broadcast rules:

- Sending writes one delivery row for each customer who agreed, unique by broadcast and customer. A background worker claims each row with one atomic update, so a retry or a second API instance cannot send it again
- Consent and the account status are read again just before each message. Whoever opted out in between is skipped
- An SMS without a clear answer from the provider becomes `unconfirmed` and is never repeated automatically. A message that certainly was not sent is tried up to three times
- When a product marked as new first leaves `DRAFT` for `ACTIVE`, one in-app `NEW_PRODUCT` broadcast goes to those who asked for new products

`AdminProduct`: `{ id, slug, name, description, categoryId, franchiseId, status, isNew, images: [url], attributes: [{ name, value }], variants: [{ id, sku, name, price, compareAtPrice, stock, active }], updatedAt }`, every text in three languages.

Product rules: prices are at least `0.01`; `compareAtPrice` is higher than `price`; SKUs are unique and generated from the slug when empty; when there are several variants each has an `az` name; an `ACTIVE` product has at least one active variant. Errors name the field, for example `variants[1].sku`.

`sort` on `GET /admin/products` is a column and a direction: `name`, `category`, `franchise`, `price`, `stock`, `status` or `updated`, then `_asc` or `_desc`. Anything else means newest first.

A bulk update changes every variant of up to 100 products, or nothing at all. Price modes: `SET`, `INCREASE_PERCENT`, `DECREASE_PERCENT`, rounded half up to two digits. Stock modes: `SET`, `ADD`, where `ADD` takes a negative number to subtract. An old price that is no longer higher than the new price is cleared.

Uploads accept JPEG, PNG and WebP up to 8 MB and 24 megapixels; the type is read from the content, not from the name. The API stores `images/{id}/320.webp`, `640.webp` and `1280.webp`, never enlarging the original, and returns the address of the largest. Clients swap the file name for the width they need. Wrong types answer `415`, oversized files `413`, damaged files `400`, and `503` means no bucket is configured.

## 6. Sessions in the web app

The browser never holds a token. Next.js route handlers under `/api/session` call the API and keep the access and refresh tokens in httpOnly, `SameSite=Lax` cookies. `/api/backend/*` forwards authenticated requests to the API, refreshing once on `401`. It passes `X-Forwarded-For` on, so limits for guests count the visitor and not the web server. Server components call the API directly through `API_URL`.

## 7. Search engines and link previews

- Page metadata comes from `pageMetadata` in `apps/web/src/lib/seo.ts`: title, description, canonical address, `hreflang` for `az`, `ru`, `en` and `x-default`, and the preview image. Every public page uses it
- `NEXT_PUBLIC_SITE_URL` is the origin of every absolute address and is fixed at build time
- `/sitemap.xml` lists the home page, catalogue, categories and anime universes that have products, products, branches, contact and support, in all three languages. It answers `500` when the API is down, so a search engine keeps the previous copy
- The catalogue address without search, sorting and stock is the canonical one. Search results, the cart, the account and notifications are not indexed
- Preview images are `apps/web/public/brand/social-<locale>.webp`, 1200x630. A product uses its own picture

## 8. Integrations

| Need | Plan |
|---|---|
| SMS | `OtpSender` and `SmsSender` interfaces; a logging sender locally, Brevo in production. `SmsSender` uses Brevo when `BREVO_API_KEY` and `BREVO_SMS_SENDER` are set; in production without them SMS broadcasts answer `503` |
| Payments | Payriff Gateway API v3 behind `PaymentProvider`; an emulator for development, see `docs/payments.md` |
| Media | S3-compatible bucket behind `MediaStorage`, uploaded through the API, WebP variants; `adobe/s3mock` in `compose.yaml` for development |
| Maps | Leaflet with OpenStreetMap tiles |
| AI chat | Provider-agnostic `AssistantProvider`, grounded in the store FAQ and catalogue; the built-in one matches words and needs no service |
| Hosting | Docker images for `web` and `api`, PostgreSQL and Redis, Coolify, scheduled database backups |
