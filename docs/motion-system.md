# Motion system

Motion is part of the product: the store should feel alive. It follows one idea, timing from animation: a quick anticipation, a fast move, a small overshoot, then rest.

## 1. Rules

- Animate `transform`, `translate`, `rotate`, `scale` and `opacity` only
- Use the shared primitives. A new primitive belongs in `apps/web/src/components/motion`
- `prefers-reduced-motion` removes movement and keeps every feature working
- Content never depends on an animation to become visible
- No autoplaying sound, no flashing, nothing that moves faster than three times a second
- Ambient loops (marquee, float, spin) are for the storefront hero and ribbons only

## 2. Easing

| Token | Curve | Use |
|---|---|---|
| `ease-pop` | `cubic-bezier(0.2, 1.25, 0.35, 1)` | Anything that arrives or is pressed; overshoots |
| `ease-swift` | `cubic-bezier(0.65, 0, 0.2, 1)` | Wipes and travel |
| `ease-out-soft` | `cubic-bezier(0.16, 1, 0.3, 1)` | Following the pointer |

Durations: feedback 160 to 240ms, hover 300 to 500ms, entrance 700ms, page transition about 600ms.

## 3. Primitives

| Name | What it does | Where |
|---|---|---|
| `EyecatchProvider` + `TransitionLink` | The signature. Two slanted bands wipe across like an anime eyecatch, the route changes behind them, they leave the other side | Navigation between storefront pages |
| `reveal` | Rises into view as the section scrolls in, staggered by `--i` | Cards and headings below the fold |
| `rise` | Entrance on load, staggered by `--rise-delay` | Page heroes, filtered grids |
| `Marquee` | Endless ribbon, pauses on hover | Home page ribbons |
| `Tilt` | Leans toward the pointer, mouse only | Product card, product gallery |
| `PointerParallax` + `Layer` | Depth that follows the pointer | Home hero |
| `shine` | A highlight sweeps across on hover | Product and category art |
| `float`, `spin-slow` | Slow ambient loop | Hero stickers, mascot |
| `pop` | Short scale bounce when a value changes | Cart badge, cart total |
| `flyToCart` | The product flies into the cart and the cart bounces | Add to cart |
| `MysteryToy` | The box shakes, the lid jumps, shapes burst out | Mystery Box section |
| `BoxOpening` | The box waits in the middle and shakes, the lid jumps, the items fly out to their places one after another. About 1.4 seconds of suspense, can be skipped. With reduced motion the open box and its items are shown at once | Opening a delivered Mystery Box |

## 4. Page transition rules

- Cover takes about 280ms, the route is pushed, the bands leave when the new path is live
- If the new page takes longer than 2.5 seconds the bands leave anyway
- Skipped for reduced motion, modified clicks, new tabs, and links to the current path such as catalogue filters

## 5. What not to do

- Do not animate layout properties
- Do not stack two entrance effects on one element
- Do not block input while something decorative plays, apart from the page wipe
- Do not add motion to the admin panel beyond what shadcn/ui ships
