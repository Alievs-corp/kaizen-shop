# Design specification

The visual language of Kaizen Shop is called **cel**. It borrows from how anime is painted: flat colour, one hard-edged shadow tone, a dark outline, and manga panel layout. The store should feel like stepping into an episode: loud, fast and playful, while prices, stock and checkout stay plain and readable.

This document is locked. Changing a pattern described here needs an issue labelled `type: design-change` and the lead's approval.

## 1. Hard rules

- No gradients of any kind. Depth is a second solid tone with a hard edge
- No emoji
- Icons come from `iconsax-reactjs` only
- Colours come from `apps/web/src/styles/tokens.css` only
- Below 1024px the header carries no navigation menu; the bottom tab bar does
- No invented facts in the interface: no fake reviews, counts, events or discounts. Demo data says it is demo data

## 2. Colour

| Token | Value | Use |
|---|---|---|
| `ink` | `#17122e` | Text, outlines, shadows, footer |
| `ink-soft` | `#4b4668` | Secondary text |
| `paper` | `#ffffff` | Page and card background |
| `mist` / `mist-deep` | `#f1f0fa` / `#e2e0f2` | Quiet bands, disabled states |
| `cobalt` / `cobalt-deep` | `#3a2bff` / `#2718c4` | Primary brand field: hero, loyalty, catalogue |
| `sakura` / `sakura-deep` | `#ff3f88` / `#d41d66` | Energy: add to cart, activity, focus ring |
| `sun` / `sun-deep` | `#ffd32e` / `#f0ae00` | Main call to action, Mystery Box, selection |
| `mint` / `mint-deep` | `#12d39a` / `#079a6e` | Success, stock, branches |
| `danger` | `#d9213c` | Destructive actions and errors |

Text on a colour field: `paper` on `cobalt` and `ink`; `ink` on `sakura`, `sun`, `mint` and `paper`. Never put `paper` text on `sun` or `mint`.

Categories and franchises carry an `accent` (`cobalt`, `sakura`, `sun`, `mint`) set from the admin panel. `tint-<accent>` plus `tint-field` paints a surface with it.

### Light and dark theme

The store and the admin panel have both. Until the visitor chooses, the theme follows the system setting. The choice is kept in the browser under `kaizen-theme`, and a script in `<head>` sets `data-theme` on `<html>` before the first paint.

| Token | Light | Dark |
|---|---|---|
| `ink` | `#17122e` | `#f4f2ff` |
| `ink-soft` | `#4b4668` | `#bcb6da` |
| `paper` | `#ffffff` | `#1c1738` |
| `mist` / `mist-deep` | `#f1f0fa` / `#e2e0f2` | `#272050` / `#3a3266` |
| `line` (outlines, used by `border-ink`) | `#17122e` | `#7d74b0` |
| `drop` (hard shadows) | `#17122e` | `#0a0718` |

- Brand colours are the same in both themes. `bg-sun`, `bg-sakura`, `bg-mint`, `bg-cobalt` and `tint-field` switch `ink`, `paper` and `line` back to their light values inside them, so text on a colour field never changes
- `bg-paper`, `bg-mist`, chips and fields return to the values of the theme, also inside a colour field
- `night` and `day` never change. Use `bg-night` for surfaces that are dark in both themes: the footer, the black ribbon, the admin sidebar
- `text-danger` and `text-cobalt` use a lighter tone in the dark theme
- Use the `dark:` variant only when the tokens cannot express the difference

## 3. Typography

| Role | Family | Notes |
|---|---|---|
| Display | Alumni Sans, 900 italic, uppercase | Headlines, prices, rank names. Class `display` |
| Body | M PLUS Rounded 1c, 400 to 800 | Everything you read |
| Sound effect | Dela Gothic One | Short Japanese words used as decoration. Class `sfx`, always `aria-hidden` unless it is a label |

The `₼` sign comes from a one-glyph face of our own (`manat.woff2`, `manat-italic.woff2`): the display family draws it as a solid blot and the body family lacks it.

Fonts are subset and self-hosted in `apps/web/src/app/fonts`. A new language or symbol means regenerating the subsets and checking `Ə ə Ğ ğ Ş ş Ç ç İ ı Ö ö Ü ü ₼` and Cyrillic.

Dela Gothic One has no `Ə`. Never set Azerbaijani text in it.

## 4. Shape and depth

- Radius: `rounded-cel` (18px) for panels and cards, full pill for buttons and chips
- Outline: 2px `ink`
- Shadow: hard offset only, `shadow-cel-sm` 3px, `shadow-cel` 5px, `shadow-cel-lg` 9px
- `shade`: a rotated solid shape in the deep tone, the cel shadow of a panel
- `halftone`: dot screen, used once per section at most
- Speed lines (`SpeedLines`): radial rays behind a hero or showpiece section

## 5. Layout

- Container: `wrap`, at most 80rem, 1rem side gutter
- Full-bleed colour sections alternate with white and mist sections
- Category grid is a manga page: one large panel, smaller panels around it
- Product grid: 2 columns on phones, 3 on tablets, 4 on desktop
- Minimum touch target 44px on the storefront; the admin panel is desktop first and may use 36px controls

## 6. Components

| Component | Rule |
|---|---|
| Button | `btn` with `btn-sun` (primary), `btn-sakura` (buy), `btn-cobalt`, `btn-paper`. Lifts on hover, presses into its shadow on tap |
| Chip | `chip`; selected state is `aria-current="true"` |
| Field | `field`, pill shaped |
| Product card | Trading card: art on a tinted field with a shine sweep, name and price below. No quick add on the card |
| Section head | Japanese word above, display title, optional chip link on the right |
| Header | Logo, search, theme, language, profile and cart. Navigation links only from 1024px |
| Bottom tabs | Home, Catalogue, Activity, Cart, Profile. Icon switches to `Bold` and lifts when active |
| Empty and coming soon | Mascot, one sentence, one action |

## 7. Imagery

- Art is original. Never reproduce a character, logo or composition from an existing anime, game or brand
- Product art is a transparent WebP, 640x640, under `apps/web/public/demo/products`
- The mascot, a fox-eared shopkeeper in a cobalt hoodie, lives in `apps/web/public/brand`
- Generate on a pure green background and cut it out, so the art works on every tint

## 8. Voice

Azerbaijani first, then Russian and English. Short sentences, second person, verbs on buttons. Say what happens: "Səbətə at", then "Səbətdədir". Errors say what to do next.

## 9. Admin panel

The admin panel is a working tool, not a showroom. It uses shadcn/ui with the brand tokens mapped in `apps/web/src/styles/admin.css`: dark `ink` sidebar, `cobalt` primary, quiet surfaces, no decorative motion, no sound-effect type.
