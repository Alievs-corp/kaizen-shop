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

`AuthResponse`: `{ accessToken, refreshToken, tokenType, expiresIn, user }`. `User`: `{ id, phone, name, role, locale }`.

Admin (`STAFF` or `ADMIN`):

| Method and path | Data |
|---|---|
| `GET /admin/dashboard` | `{ productCount, activeProductCount, outOfStockCount, lowStockCount, categoryCount, franchiseCount, customerCount }` |
| `GET /admin/categories` | `[{ id, parentId, slug, name: { az, ru, en }, accent, imageUrl, sortOrder, active, productCount }]` |
| `POST /admin/categories`, `PUT /admin/categories/{id}` | body `{ slug, name, parentId, accent, imageUrl, sortOrder, active }`, slug generated from the `az` name when empty |
| `DELETE /admin/categories/{id}` | `409` while it has products or children |
| `GET /admin/products` | page of `{ id, slug, name, categoryName, franchiseName, price, stock, status, imageUrl, updatedAt }`. Query: `q`, `category`, `status` (`DRAFT`, `ACTIVE`, `ARCHIVED`), `page`, `size` |

## 6. Sessions in the web app

The browser never holds a token. Next.js route handlers under `/api/session` call the API and keep the access and refresh tokens in httpOnly, `SameSite=Lax` cookies. `/api/backend/*` forwards authenticated requests to the API, refreshing once on `401`. Server components call the API directly through `API_URL`.

## 7. Integrations

| Need | Plan |
|---|---|
| SMS | `OtpSender` and `SmsSender` interfaces; a logging sender locally, Brevo transactional SMS in production |
| Payments | Payriff Gateway API v3 behind `PaymentProvider`; an emulator for development, see `docs/payments.md` |
| Media | S3-compatible bucket, signed uploads, WebP variants |
| Maps | Leaflet with OpenStreetMap tiles |
| AI chat | Provider-agnostic `AssistantProvider`, grounded in the store FAQ and catalogue |
| Hosting | Docker images for `web` and `api`, PostgreSQL and Redis, Coolify, scheduled database backups |
