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
| `GET /activity/news`, `GET /activity/news/{slug}` | page of `{ id, slug, title, summary, accent, imageUrl, publishedAt }`, newest first; one post is `{ post, body }` |

`Event`: `{ id, slug, kind, title, summary, place, accent, imageUrl, startsAt, endsAt, registrationClosesAt, capacity, remaining, registration }`. `kind` is `MEETUP`, `FESTIVAL` or `SCREENING`; `capacity` and `remaining` are null without a limit; `registration` is `OPEN`, `FULL`, `CLOSED` or `CANCELLED`.

`Giveaway`: `{ id, slug, kind, title, prize, accent, imageUrl, opensAt, closesAt, drawnAt, winnerCount, entryCount, phase }`. `kind` is `GIVEAWAY` or `CONTEST`; `phase` is `UPCOMING`, `OPEN`, `CLOSED` or `DRAWN`.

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
| `GET`, `POST /admin/activity/events`, `PUT`, `DELETE /admin/activity/events/{id}` | `{ id, slug, kind, title, summary, description, place, accent, imageUrl, startsAt, endsAt, registrationClosesAt, capacity, registeredCount, active, cancelled, updatedAt }`, texts in three languages. Capacity cannot go below the number registered. Deleting answers `409` while it has registrations |
| `GET /admin/activity/events/{id}/registrations` | `[Participant]` |
| `GET`, `POST /admin/activity/giveaways`, `PUT`, `DELETE /admin/activity/giveaways/{id}` | `{ id, slug, kind, title, prize, rules, accent, imageUrl, opensAt, closesAt, drawnAt, winnerCount, entryCount, active, updatedAt }`. Changing answers `409` after the draw, deleting answers `409` while it has entries |
| `GET /admin/activity/giveaways/{id}/entries` | `{ entries: [Participant], draw: { seed, entryCount, entriesDigest, actorId, createdAt, winners: [entryId] } \| null }` |
| `POST /admin/activity/giveaways/{id}/draw` | body `{ entryIds }`, used for a contest only. Data as above. `409` before entries close, without entries or after an earlier draw |
| `GET`, `POST /admin/activity/news`, `PUT`, `DELETE /admin/activity/news/{id}` | `{ id, slug, title, summary, body, accent, imageUrl, publishedAt, active, updatedAt }`. A post with a future `publishedAt` appears at that time |
| `GET /admin/settings`, `PUT /admin/settings` | same shape as `GET /settings`. `PUT` is for `ADMIN` only |

`AdminProduct`: `{ id, slug, name, description, categoryId, franchiseId, status, isNew, images: [url], attributes: [{ name, value }], variants: [{ id, sku, name, price, compareAtPrice, stock, active }], updatedAt }`, every text in three languages.

`Participant`: `{ id, name, phone, answer, won, createdAt }`.

A giveaway draw is random and can be repeated by anyone who has the record: for every entry take the SHA-256 of `seed:entryId` in hexadecimal, sort ascending, and the first `winnerCount` entries win. `entriesDigest` is the SHA-256 of all entry ids, sorted and joined with line feeds, so a missing or added entry shows. The seed is created at the moment of the draw. In a contest staff choose the winners and there is no seed. Both are drawn once, stored in `giveaway_draws` and written to the audit log.

Product rules: prices are at least `0.01`; `compareAtPrice` is higher than `price`; SKUs are unique and generated from the slug when empty; when there are several variants each has an `az` name; an `ACTIVE` product has at least one active variant. Errors name the field, for example `variants[1].sku`.

`sort` on `GET /admin/products` is a column and a direction: `name`, `category`, `franchise`, `price`, `stock`, `status` or `updated`, then `_asc` or `_desc`. Anything else means newest first.

A bulk update changes every variant of up to 100 products, or nothing at all. Price modes: `SET`, `INCREASE_PERCENT`, `DECREASE_PERCENT`, rounded half up to two digits. Stock modes: `SET`, `ADD`, where `ADD` takes a negative number to subtract. An old price that is no longer higher than the new price is cleared.

Uploads accept JPEG, PNG and WebP up to 8 MB and 24 megapixels; the type is read from the content, not from the name. The API stores `images/{id}/320.webp`, `640.webp` and `1280.webp`, never enlarging the original, and returns the address of the largest. Clients swap the file name for the width they need. Wrong types answer `415`, oversized files `413`, damaged files `400`, and `503` means no bucket is configured.

## 6. Sessions in the web app

The browser never holds a token. Next.js route handlers under `/api/session` call the API and keep the access and refresh tokens in httpOnly, `SameSite=Lax` cookies. `/api/backend/*` forwards authenticated requests to the API, refreshing once on `401`. Server components call the API directly through `API_URL`.

## 7. Search engines and link previews

- Page metadata comes from `pageMetadata` in `apps/web/src/lib/seo.ts`: title, description, canonical address, `hreflang` for `az`, `ru`, `en` and `x-default`, and the preview image. Every public page uses it
- `NEXT_PUBLIC_SITE_URL` is the origin of every absolute address and is fixed at build time
- `/sitemap.xml` lists the home page, catalogue, categories and anime universes that have products, products, branches and contact, in all three languages. It answers `500` when the API is down, so a search engine keeps the previous copy
- The catalogue address without search, sorting and stock is the canonical one. Search results, the cart and the account are not indexed
- Preview images are `apps/web/public/brand/social-<locale>.webp`, 1200x630. A product uses its own picture

## 8. Integrations

| Need | Plan |
|---|---|
| SMS | `OtpSender` and `SmsSender` interfaces; a logging sender locally, Brevo transactional SMS in production |
| Payments | Payriff Gateway API v3 behind `PaymentProvider`; an emulator for development, see `docs/payments.md` |
| Media | S3-compatible bucket behind `MediaStorage`, uploaded through the API, WebP variants; `adobe/s3mock` in `compose.yaml` for development |
| Maps | Leaflet with OpenStreetMap tiles |
| AI chat | Provider-agnostic `AssistantProvider`, grounded in the store FAQ and catalogue |
| Hosting | Docker images for `web` and `api`, PostgreSQL and Redis, Coolify, scheduled database backups |
