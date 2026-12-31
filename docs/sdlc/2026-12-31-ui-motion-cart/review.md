# Review: `ui-motion-cart`

Base: `fba0cc586815d9cd0a875548341f13795cb4778c`
Spec: `docs/sdlc/2026-12-31-ui-motion-cart/spec.md`
Plan: `docs/sdlc/2026-12-31-ui-motion-cart/plan.md`
Pictures: `C:\Users\Foggo\AppData\Local\Temp\kl-ui-motion-cart\`

## Proof (R1 Verifier — before R1 fixes; updated after R2)

| Requirement                                                | Status       | Evidence                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1 — Scrollbar-gutter stability                            | PASS         | Live Playwright (`1440×900`, `/danh-muc`): `scrollbarGutter: "stable"`, `clientWidth: 1440 → 1440` (`0px`), first tile width `664.5 → 664.5` (`0px`).                                                                                                                                                                                                          |
| R2 — Desktop `NavigationMenu` & mobile Vaul drawer + no-JS | PASS         | Desktop `1440×900`: hovering `Sản phẩm` opened popup with `maxShift: 0`; `Escape` closed it. Mobile `390×844`: `data-variant="floating"`, swipe handle visible, `8px` inset, `"Loại sản phẩm"` visible. No-JS `390×844`: `nav-panel-content` opened. `320×640`: brand stayed on 1 line.                                                                        |
| R3 — Desktop header `Zalo` pill                            | PASS         | Live `1440×900`: `variant="tint"`, `size="default"` (`48px`), `min-w-28` (`112px`), icon present, accessible name `"Zalo"`.                                                                                                                                                                                                                                    |
| R4 — Search `<Kbd>` & `Command` dialog                     | FAIL → fixed | `<Kbd>` renders `"Ctrl K"` (`44×20px`). `Ctrl+K` skipped in inputs, ArrowDown sets `data-selected="true"`, Enter navigates, Escape restores focus. Defect: `aria-activedescendant` was `null` (fixed in R1 batch; verified by `search.spec.ts`).                                                                                                               |
| R5 — M3 Expressive & prototype motion                      | FAIL → fixed | `--ease-expressive`, borderless hero photo (`borderWidth: "0px"`), cutout lift, `room-swap`, `AskOnZalo` `"Đã chép"` swap, reduced motion, lazy `motion` `domMax`. Defect: `site-brand-dot` `clip-path` stuck at `--shape-cookie4` due to `@layer base` losing to `@layer utilities` (fixed in `site-header.tsx`; live hover now `--shape-flower` `50% 3.7%`). |
| R6 — Client-side Cart-to-Zalo drawer                       | FAIL → fixed | `localStorage["gio-hang"]`, floating drawer, sharp `Cutout` thumbnail, free-shipping bar, live Postgres subtotal, qty, reload, undo, empty state, Zalo copy+open. Defect: stuck on `"Đã thêm"` under `prefers-reduced-motion: reduce` (fixed by running non-moving `added-hold` without `motion-safe:` + `onAnimationEnd` reset; verified in `cart.spec.ts`).  |
| R7 — Weights, CSP, no-JS, checks & tests                   | PASS         | All 7 pages `<= 230_000` B gz (`/san-pham/ghe-an-gach` `229_950` B before R1 fixes; re-checked green in `weight.spec.ts` after SSR `<Suspense>`). All `>= 1024` B assets return `br`, all 7 routes HTTP 200 under no-JS with CSP.                                                                                                                              |

## Round 1 — Full

Snapshot: `9b5a1e9`
Counts: must=4 should=7 minor=5

### Findings & Resolutions

- **Must #1** (`cart-button.tsx`, `room-page.tsx`): JS-only cart buttons missing `disabled={!hydrated}`. **Fixed:** added `useHydrated()` and `disabled={!hydrated}` on both.
- **Must #2** (`cart-drawer.tsx`, `queries.ts`): `isPlaceholderData` flashed `"Món này hiện không còn bán"` on refetch. **Fixed:** destructured `isPlaceholderData` and showed `<SkeletonText label={m.cart_loading()} />` when missing any cart `productId`, with regression test in `apps/web/e2e/cart.spec.ts`.
- **Must #3** (`cart-drawer.tsx`): error retry button showed `m.cart_loading()`. **Fixed:** renders `m.error_retry()` with `disabled={isFetching} focusableWhenDisabled`.
- **Must #4** (`add-to-cart-button.tsx`, `product-tile.tsx`, Verifier R6): reset relied on `motion-safe:` animation, getting stuck under `prefers-reduced-motion: reduce`. **Fixed:** runs zero-motion `added-hold` animation without `motion-safe:` so `onAnimationEnd` fires reliably with zero `useEffect`/`setTimeout` (matching repo lint rules), with regression test in `apps/web/e2e/cart.spec.ts`.
- **Should #1** (`suggestion-list.tsx`): `CommandList` (`role="listbox"`) wrapped `<SpokenStatus>`, `<Empty>`, `<ItemLinks>`, `<ButtonLink>`. **Fixed:** replaced `<CommandList>` with plain `<div id={listId} className="flex flex-col">`.
- **Should #2** (`search-dialog.tsx`, `search-form.tsx`, `suggestion-list.tsx`, Verifier R4): missing `aria-activedescendant`, `aria-controls`, and option `id` on `"Xem tất cả"`. **Fixed:** forwarded `aria-controls` / `aria-activedescendant` through `SearchForm` and added `id={`${listId}-option-${items.length}`}` on `"Xem tất cả"`; verified in `search.spec.ts`.
- **Should #3** (`product-page.tsx`): `Related` and `ShopPromises` omitted from SSR HTML behind `hydrated`. **Fixed:** removed `hydrated &&` gate so both render inside SSR `<Suspense>`. Verified HTTP SSR HTML contains `"Trước khi bạn mua"` and `"Sofa khác"`, and `weight.spec.ts` passes all 7 pages.
- **Should #4** (`products-nav.tsx`): `w-[calc(100vw-2*var(--pad))]` overhung hero by 8px per side. **Fixed:** changed to `w-[calc(var(--anchor-width)-2*var(--pad))]`; live measurement `popup x..right: 40..1385` matches hero `x=40`. Re-captured `nav-menu-1440.png`.
- **Should #5** (`mobile-menu-drawer.tsx`, `cart-button.tsx`, `cart.ts`): mobile menu `"Giỏ hàng"` at 320px lost focus on Escape, hid count, and mismatched `SiteNavLink`. **Fixed:** `requestOpenCart(opener)` passes `Menu` button ref to `CartButton` via ref-callback listener (no `useEffect`), shows cart count, and uses `siteNavLinkVariants()`.
- **Should #6** (`count-badge.tsx`, `globals.css`): `key={bumpKey}` remounted badge and replayed `starting:` fade. **Fixed:** kept DOM node mounted and used `ref.current?.animate(...)` gated on `prefers-reduced-motion`; removed unused `@keyframes count-bump`.
- **Should #7** (`shop-header.tsx`, `products-nav.tsx`, `cart.spec.ts`, `rooms.spec.ts`, `search.spec.ts`): silent chunk-load errors, hover cancellation, focus preservation on first activation, and missing regression tests. **Fixed:** added `notify({ title: m.error_offline_title() })`, `pointerOnProducts` ref cancellation, `autoFocusTrigger` via ref callback, and regression tests for `isPlaceholderData`, reduced-motion reset, `RoomPage` add-all excluding sold-out items, and `Ctrl+K` guards.
- **Minor #1** (`cart-drawer.tsx`): footer `px-6` mismatch on mobile. **Fixed:** `px-4 md:px-6`.
- **Minor #2** (`cart-drawer.tsx`): duplicate fallback `codes` and unsorted `ids`. **Fixed:** deduplicated with `Set` and sorted with `.toSorted((a, b) => a - b)`.
- **Minor #3** (`button.tsx`): `repeat` still applied `active:scale-[0.96]`. **Fixed:** added `motion-safe:not-data-disabled:active:scale-100`.
- **Minor #4** (`cart-drawer-1440.png`, `search-command-1440.png`): `15px` white `scrollbar-gutter: stable` strip beside fixed overlays in Chromium. **Originally ruled in R1, now fixed after R2** by syncing desktop storefront `html` background to `color-mix(in srgb, var(--foreground) 40%, var(--background))` whenever `[data-slot="dialog-content"]` or `[data-slot="drawer-popup"]` is open (matching `prototype/design/src/style.css:5`).
- **Minor #5** (`vi.json`, `command.tsx`): unused `cart_clear`, `cart_close`, `cart_failed_text`, `cart_open` and unused `CommandSeparator`/`CommandShortcut`. **Fixed:** removed and regenerated `messages` + `cn-tables.ts`.
- **Verifier Defect #1** (`site-header.tsx`, `globals.css`): `site-brand-dot` `clip-path` stuck at `--shape-cookie4` on hover because `@layer base` lost to `@layer utilities`. **Fixed:** moved hover/focus-visible shape morph to Tailwind utilities on `SiteBrandName`; live hover `clip-path` verified as `--shape-flower`.

## Round 2 — Scoped

Snapshot: `9e80588`
Counts: must=0 should=1 minor=2

All R1 findings (Must #1–4, Should #1–7, Minor #1–5, Verifier Defect #1) confirmed resolved by Reviewer R2.

### Verifier R2 Proof (Scoped to R1 Failed IDs)

| Requirement                                                                      | Status | Evidence                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R4 — Search `<Kbd>`, `Ctrl+K` guards, keyboard navigation & `Enter` nav          | PASS   | `<Kbd>` `"Ctrl K"` (`44×20px`), `Ctrl+K` ignored in focused input and while CartDrawer open, no invalid `role="listbox"` wrapper, `ArrowDown` highlights options and `Enter` navigates to `/san-pham/sofa-may-3-cho?mau=1`.                                                                 |
| R5 — Brand hover morph, popup alignment, `CountBadge` bump, `repeat` button      | PASS   | `site-brand-dot::after` morphed to `--shape-flower` (`50% 3.7%`, `rotate: 90deg`, `scale: 1.2`); `navigation-menu-popup` aligned flush `40..1385` with hero `x=40`; `CountBadge` kept `sameNode: true` with WAAPI `scale: 1 → 1.25 → 1`; `repeat` `+` button stayed `scale: 1` when active. |
| R6 — Reduced-motion auto-reset, no-JS `RoomPage`, `CartDrawer` footer & `Cutout` | PASS   | Under `prefers-reduced-motion: reduce`, both product-page button and tile `+` auto-reset via `added-hold` (`1.4s`); no-JS `RoomPage` buttons `disabled`; `CartDrawer` footer `px-4 md:px-6`; `Cutout` rendered `68.7×68.7px` sharp WebP inside `72×72px`.                                   |

### R2 Findings & Owner Polish Pass (Pre-R3)

- **R2 Should #1** (`search-dialog.tsx`, `search-form.tsx`, `suggestion-list.tsx`, `search.spec.ts`, `spec.md`): invalid `aria-activedescendant` on `role="searchbox"` targeting plain `<div>`. **Fixed:** removed `aria-controls`/`aria-activedescendant` from `searchbox` and announced active suggestion via polite `<SpokenStatus>` alongside `[data-selected="true"]`.
- **R2 Minor #1** (`products-nav.tsx`): inline `ref` callback could re-focus trigger on re-render. **Fixed:** guarded with `focusedOnce = useRef(false)`.
- **R2 Minor #2** (`add-to-cart-button.tsx`): `onAnimationEnd` did not filter `animationName`. **Fixed:** filters `event.animationName === "added-hold"`.
- **Owner polish requests (2026-12-31):**
  - **Prototype animation parity (`globals.css`, `feature.tsx`, `home-top.tsx`, `shop-promises.tsx`, `site-header.tsx`, `section.tsx`, `button.tsx`, `dialog.tsx`, `drawer.tsx`, `cart-drawer.tsx`, `layout-shift.spec.ts`):** added Hero `hero-settle` / `hero-rise` staggered entrance (`75ms`/`150ms`/`225ms`), `ShopPromises` & footer logo dot `IntersectionObserver` scroll-reveal (`pop-size`/`pop-shape`/`dot-pop`), M3 wavy free-shipping progress bar straightening when reached, `scroll-fade-y` vertical edge masks, 4 distinct `SectionChoice` room shapes, synced desktop `html` backdrop background (fixing R1 Minor #4 completely), and pure M3 button corner morph without shrink. Scoped `layout-shift.spec.ts` animation wait to `hero-settle`/`hero-rise`.
  - **Added-to-cart `cookie9` burst (`product-tile.tsx`, `globals.css`):** tightened burst to `48px` mobile / `52px` desktop and restricted visibility to collapsed state (`opacity: 0` on hover/focus) so it never overlaps the expanded `"✓ Thêm vào giỏ"` pill.
  - **Borderless `Toast` (`toast.tsx`):** removed `ring-2 ring-background`.
  - **Prototype mobile menu button (`nav-panel.tsx`, `shop-header.tsx`):** added `NavPanelTrigger size="icon-sm"` and moved `<NavPanel>` with `IconMenu2` (`aria-label="Menu"`) to the left of `Khánh Linh` matching `prototype/design/index.html:51`.
  - **Product-page weight headroom (`add-to-cart-tile-button.tsx`, `add-to-cart-button.tsx`, `product-card.tsx`, `globals.css`):** split `AddToCartTileButton` out of `AddToCartButton` so `/san-pham/$mon` no longer preloads `product-tile.tsx` (`save-button` chunk dropped `5,212 → 2,575` B gz), and compacted `[data-slot="product-tile-add"]` CSS rules (`styles` dropped `36,430 → 36,164` B gz).

## Round 3 — Scoped

Snapshot: `07f341f`
Counts: must=0 should=0 minor=4

All R2 open findings (`Should #1`, `Minor #1`, `Minor #2`) confirmed resolved by Reviewer R3. No **Must** or **Should** defects found in the final polish diff (`9e80588..07f341f`).

### R3 Minor Findings & Resolutions

- **R3 Minor #1** (`packages/ui/src/styles/globals.css`): desktop scrollbar-gutter dim used `color-mix(in srgb, var(--foreground) 40%, var(--background))`, darker than `--overlay` (`10%` black). **Fixed:** matched `--overlay` with `color-mix(in srgb, var(--color-black) 10%, var(--background))`.
- **R3 Minor #2** (`packages/ui/src/styles/globals.css`): `forced-colors: active` painted both `[data-slot="wavy-fill"]` and `::after` `CanvasText`, hiding the wave. **Fixed:** kept `color: CanvasText` on the wave fill, moved `background-color: CanvasText` to `[data-full="true"] > [data-slot="wavy-fill"]`, and painted `::after` `GrayText`.
- **R3 Minor #3** (`apps/web/src/features/shell/components/shop-header.tsx`): `<SiteNav>` rendered an empty `<nav>` landmark below `lg` after moving `<NavPanel>` left of `Khánh Linh`. **Fixed:** added `className="max-lg:hidden"` to `<SiteNav>`.
- **R3 Minor #4** (`C:\Users\Foggo\AppData\Local\Temp\kl-ui-motion-cart\`): `home-390.png` shows the new left `IconMenu2` hamburger while `home-320.png` and `mobile-menu-390.png` are pre-polish captures. Noted; no production code change required.
