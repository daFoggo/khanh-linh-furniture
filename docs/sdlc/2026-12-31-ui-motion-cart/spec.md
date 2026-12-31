# Spec: Material 3 Expressive Motion, NavigationMenu, Command/Kbd Search, Zalo Header Color & Cart-to-Zalo

Status: approved (delegated by owner on 2026-12-31: "cứ đề xuất hướng tốt nhất mà triển khai theo quy trình đi")
Source: conversation 2026-12-31
Record: none

## Intent

> 1. xem áp dụng component navigation của shadcn cho base phần navigation của web
> 2. nút zalo thiếu màu và chức năng carts như cũ đâu rồi?
> 3. khi t nhấn search bar tìm kiếm ko hiểu sao cả web bị scale up lên? và đã sử dụng các component shadcn cho phần search, kbd, này chưa,... nếu chưa thì nghiên cứu xem
> 4. 1 vấn đề siêu siêu lớn hiện tại là full web chẳng có animation chút nào như bản prototype, từ việc sử dụng animation thuần túy qua tailwind ( sử dụng các skilsl ui liên quan để xử lý ), cho tới animation như gsap hay motion,... ( cũng xem cài đặt các official skills liên quan ).
> 5. cảm giác toàn web bị thô, animation quá cứng/nhanh so với https://m3.material.io/styles ấy
> 6. tất cả dữ liệu web đang đưa vào đều là mock và chưa hoạt động trên csdl thực tế cũng như backend hay web quản trị hoạt động thực sự à?
>
> — owner, 2026-12-31

> cứ đề xuất hướng tốt nhất mà triển khai theo quy trình đi
>
> — owner, 2026-12-31

> navigation bị gì mà:
>
> 1. khi hover là nó làm shifting cái header
> 2. animation ko hề giống của shadcn gốc? cứ bị khựng và lòi ra mấy cái gì ấy
> 3. button zalo làm chiều dài nhiều hơn được ko, trong dự án ko có bộ quy tắc về cách xây dựng kích cỡ button à> t nhớ các skills ui có mà
>    a. sao cái drawer nó bị gắn sát lề trang mà ko giống của shadcn là dạng tách ra hẳn nhỉ
>    b. giờ mới xem sao cái menu mobile khác biệt so với prototype thế, prototype dùng dạng giống drawer vault ấy ( chính xác thì nó giống drawer ttreen desktop nhưng nên thiết kế lại về dạng vault)
> 4. nút thêm giỏ hàng cũng ko giống prototype vậy nhỉ
> 5. hình như cái card to nhất ở hero có border đúng ko, bỏ đi cho clean
> 6. ủa vẫn đã c ó animation như bản prototype đâu? m chỉ xem mỗi ảnh prototype mà ko xem code nó à, code nó vẫn có giá trị tham khảo mà
>
> — owner, 2026-12-31 (live UI review; replaces the initial `NavPanel`, edge-docked cart drawer, top-right card `+` icon, `size="sm"` header Zalo pill, and outlined hero lead photo choices)

Note on Intent #6: Answered directly to the owner in chat before implementation — Postgres 18.7 and backend server functions are 100% real (seeded with the 44 sample products from `prototype/` via `import-sample`); `/login`, `/dashboard`, `/dashboard/accounts`, `/dashboard/faqs`, `/dashboard/password`, and `/dashboard/api/photos` are live on `main`, while Stages 4–7 (products, background removal, sales/rooms/showrooms/settings, posts) remain on separate stages/branches.

This change fixes the search-dialog viewport width jump, upgrades navigation and search to shadcn Base UI components, applies a Material 3 Expressive motion layer (`packages/ui` CSS tokens + async `LazyMotion` `domMax`), styles the header `Zalo` pill, and amends Bản 1 (both the out-of-scope line and Req 3) to add a **client-side Cart-to-Zalo drawer** (no checkout, payment, or DB order tables — Zalo remains the conversion endpoint).

Out of scope: online checkout, SePay payment integration, DB order persistence, customer accounts, dark mode, changing `prototype/`, or Stages 4–7 dashboard work.

## Requirements

- **R1 — Scrollbar-gutter stability (bug fix):** `html.scroll-pt-head:has([data-slot="site-header"])` in `packages/ui/src/styles/globals.css` sets `scrollbar-gutter: stable` on desktop (`>= lg`) storefront pages only (matching `prototype/design/src/style.css:5` without shrinking mobile viewports, dashboard drawers, or `packages/ui/gallery`), so opening `SearchDialog`, `Dialog`, or `Drawer` causes `0px` change in `document.documentElement.clientWidth` and `0px` change in product tile width.
  - Proved by: `apps/web/e2e/search.spec.ts` checking `scrollbarGutter === "stable"` and `0px` width delta on `/danh-muc` at `1440×900`, plus `layout.spec.ts`, `drawer.spec.ts`, `layout-shift.spec.ts`, and `packages/ui` gallery e2e.
- **R2 — Shadcn `NavigationMenu` (desktop) & Vaul-style mobile menu drawer (with no-JS `NavPanel` fallback):**
  - Desktop (`lg+`) `Sản phẩm` dropdown lazy-loads shadcn `NavigationMenu` (`apps/web/src/features/shell/components/products-nav.tsx`) with an out-of-flow portal container (`portalRef`: `position: absolute; bottom: 0; height: 0`) inside `<SiteHeader>` so appending the portal never shifts flex siblings (`0px` shift on hover). Unloaded placeholder trigger omits `data-icon="inline-end"` so its width matches `NavigationMenuTrigger` identically and opens on hover (`onPointerEnter`). Popup uses authentic shadcn Base UI styling (`bg-popover shadow-md ring-1 ring-foreground/10 rounded-card corner origin-(--transform-origin)`) and `transition-[opacity,scale,translate] duration-250 ease-expressive` / `150ms ease-out` exit (`data-starting-style` / `data-ending-style`).
  - Mobile (`< lg`) places a clean hamburger icon button (`IconMenu2`, `aria-label="Menu"`, `NavPanelTrigger size="icon-sm"`) to the left of `Khánh Linh` (matching `prototype/design/index.html:51`) and keeps `<NavPanel>` / `<NavPanelTrigger>` mounted across hydration (avoiding DOM replacement and layout shift). When `!hydrated`, `<NavPanelContent>` (`bg-muted`, zero line/shadow per `design-system.md`) renders inside `<NavPanel>` so menus still open natively via `popover="auto"` without JavaScript at 820/390/320 px; once hydrated, `popoverTarget` is dropped and clicking `Menu` lazy-loads `apps/web/src/features/shell/components/mobile-menu-drawer.tsx`, a Vaul-style floating bottom sheet (`Drawer swipeDirection="down" showSwipeHandle` + `DrawerContent variant="floating"`) with swipe handle, `Kinds` (`onPick` closes drawer, inner `px-2 md:px-0` matching `NavPanelContent` column counts), secondary links, mobile `Giỏ hàng` button (`xs:hidden`), and bottom full-width tinted `Zalo` CTA.
  - Add `[data-slot="navigation-menu-content"]` and `[data-slot="navigation-menu-popup"]` to `forced-colors` and `prefers-contrast: more` rules in `packages/ui/src/styles/globals.css`.
  - Proved by: `apps/web/e2e/shell.spec.ts` (including hover 0px shift, no-JS at 820/390/320 px, hydrated 390px floating drawer, keyboard Escape, lazy photo loading, and header offset check).
- **R3 — Colored header `Zalo` pill:** On desktop (`lg+`), header `Zalo` renders as a `ButtonLink` (`variant="tint"`, `size="default"`, `min-w-28`) with `IconMessageCircle` and keeps accessible name `"Zalo"`. Define `tint` explicitly in `packages/ui/src/components/button.tsx` (`bg-primary/8 text-primary hover:bg-primary/13 active:bg-primary/13 busy:bg-primary/8`), contrast >= 4.5:1 verified by `packages/ui/src/__tests__/tokens.test.ts`. Keeps the full solid `primary` button reserved for the page's single main buying/Zalo CTA (`DESIGN.md`).
  - Proved by: `apps/web/e2e/shell.spec.ts`, `packages/ui` tests, and visual inspection.
- **R4 — Shadcn `Command` + `Kbd` search:**
  - `SearchBox` displays `<Kbd aria-hidden="true" className="ml-auto max-xl:hidden">` showing a stable width (`Ctrl K` default; `⌘K` on Apple after hydration inside a fixed-width slot so zero CLS inside `xl:w-72`), keeping `aria-label={m.nav_search()}` on `SiteSearchLink` so `shell.spec.ts` still sees `"Tìm kiếm /tim-kiem"`.
  - Global `keydown` listener for `(ctrlKey || metaKey) && key.toLowerCase() === "k"` opens `SearchDialog` (skipped when another `[role="dialog"]` / `[data-slot="drawer-popup"]` is open, or on `/login` since `SearchBox` isn't mounted there, and falls back to navigating to `/tim-kiem` if chunk load fails). Works even while typing in inputs/textareas? Skip when a non-search input/textarea/contenteditable is focused so form typing isn't hijacked.
  - `SearchDialog` composes shadcn `Command` (`shouldFilter={false}` since Postgres runs accent-insensitive search) inside `Dialog`. Preserve `<input type="search" role="searchbox">` semantics and `<a href>` suggestion links inside `role="listitem"` rows (`search.spec.ts:9-10`, `product.spec.ts:74-78`, plus middle-click/new-tab), while adding ArrowUp/ArrowDown keyboard highlight navigation over results (`data-selected="true"` + polite `<SpokenStatus>` announcement of the active item) and `Enter` behavior: if a result is highlighted via arrows, follow that link; if nothing is highlighted, submit `/tim-kiem?q=...`.
  - Keep stale-request protection, Escape focus return, and failed-chunk fallback to `/tim-kiem`.
  - Proved by: `apps/web/e2e/search.spec.ts`, `apps/web/e2e/product.spec.ts`, and `apps/web/e2e/shell.spec.ts`.
- **R5 — Material 3 Expressive motion system:**
  - `packages/ui/src/styles/globals.css`:
    - Add M3 Expressive token `--ease-expressive: cubic-bezier(0.2, 0, 0, 1);`.
    - Add `@keyframes count-bump`, `@keyframes room-swap`, `@keyframes add-burst`, and `@keyframes added-hold` (gated with `motion-safe:` at call sites so `Spinner`'s `breathe` reduced-motion fallback keeps working).
    - Upgrade `transition-control` to bouncy corner morph + `scale 150ms var(--ease-out)`.
  - `Dialog`: Overlay `duration-200 ease-out`; content `duration-300 ease-expressive` enter / `duration-200 ease-out` exit, `zoom-in-98` / `zoom-out-98`.
  - `Button`: Pure Material 3 Expressive corner-radius morph (`rounded-control` → `rounded-lg`/`rounded-xl` over `200ms ease-out`, matching `prototype/design/src/style.css:35,44-45`), with `repeat` opt-out for `-`/`+` repeat-tap buttons.
  - `Toast`: Clean dark floating pill with no white outer ring (`ring-2 ring-background` removed).
  - `SiteBrandName`: `group/site-brand` on `SiteBrand`; clover dot on `data-slot="site-brand-dot"` morphs to `shape-flower`, `rotate-90`, `scale-1.2` on hover/focus (`duration-300 ease-springy` via Tailwind utilities), plus footer scroll-reveal (`dot-pop`).
  - `HomeTop`: Prototype entrance animations (`hero-settle` on display heading and lead photo keeping opacity 1, `hero-rise` staggered `75ms`/`150ms`/`225ms` on the 3 colored hero tiles).
  - `ShopPromises`: Progressive `IntersectionObserver` scroll-reveal (`pop-size` + `pop-shape` with `75ms` stagger) and bouncy press corner morph on linked tone cards.
  - `CartDrawer` & `DialogBody`/`DrawerBody`: M3 wavy free-shipping progress indicator straightening smoothly when reached, `scroll-fade-y` scroll-driven vertical edge masks, and synced desktop `html` backdrop background eliminating the 15px white `scrollbar-gutter` strip.
  - `CountBadge`: Kept mounted without `key` remounting; increments trigger WAAPI `scale: 1 → 1.25 → 1` gated on `prefers-reduced-motion`.
  - `Disclosure`: `300ms ease-expressive` open/close, `300ms ease-bouncy` icon rotation.
  - `ProductTile` & `Feature` & `ShapeNav`: Cutout hover lift (`-translate-y-1.5` on tiles, `-translate-y-2` on hero tiles and category shapes), hero lead photo hover zoom (`scale-[1.03]`, `Photo variant="plain"` removing its 1px resting outline), hero tone deepen (`hover:bg-tone-2`), `ProductTileAdd` 75ms staggered hover label + tightened collapsed-only `cookie9` burst (`48px`/`52px`, never overlapping the expanded pill), `"Trước khi bạn mua"` `FeatureFigure` morph (`shape-cookie9`, `rotate-40` with `-rotate-40` counter-rotating icon) + bouncy arrow, 4 distinct `SectionChoice` room shapes, and back-link `<IconChevronLeft>` slide (`-translate-x-1`).
  - `AskOnZalo`: 2-layer grid-stacked `"Đã chép"` swap on `isCopied === true` (`duration-200 ease-expressive`, preserves width, accessible name, and `NoteStatus`).
  - `motion` (`apps/web`): Installed `motion` in `apps/web` with lazy `motion-features.ts` (`domMax`) + `motion-provider.tsx` (`LazyMotion strict` + `MotionConfig reducedMotion="user"`), mounted inside lazy-loaded `CartDrawer` (`AnimatePresence` + `mMotion.li layout`) for zero first-load bundle cost.
  - `RoomStage`: Keeps `SectionChoice` built-in bouncy clover + CSS `motion-safe:animate-[room-swap_250ms_var(--ease-expressive)]` gated on post-mount room switches.
  - Proved by: CSS/component review, `packages/ui` gallery e2e, `apps/web/e2e/home.spec.ts`, `apps/web/e2e/zalo.spec.ts`, `apps/web/e2e/security.spec.ts`, and live inspection.
- **R6 — Client-side Cart-to-Zalo drawer (amends Bản 1 Req 3 & out-of-scope "giỏ hàng"):**
  - Storage split into `apps/web/src/lib/cart.ts` (read/subscribe/store) and `apps/web/src/lib/cart-write.ts` (mutations) with `apps/web/src/lib/cart-actions.ts` (`notify()` toasts): `localStorage` key `"gio-hang"`, `useSyncExternalStore`, cross-tab sync, `SecurityError` in-memory fallback, dedup by `(productId, colourId, sizeId)`, max `50` lines, qty `1..99`, Undo callback.
  - Server contract (`packages/db/src/shop.server.ts` → `listCartProducts(db, productIds, now)`): live published & non-hidden products, active discounts, stock, photos; `getCartProducts` server function registered in `openFunctions`.
  - Floating drawer (`DrawerContent variant="floating"` in `packages/ui/src/components/drawer.tsx`, keeping default `"edge"` for dashboard drawers): rounded detached panel with subtle `ring-1 ring-foreground/10`, animated M3 free-shipping progress bar (when `freeShippingFrom > 0`; `<Note>` otherwise), live subtotal, `-`/qty/`+` `repeat` buttons, remove with Undo, hidden/sold-out handling, empty state, and `AskOnZalo` `"Gửi giỏ hàng qua Zalo"`.
  - Where users add to cart:
    - `ProductCard`: prototype-style bottom-right `ProductTileAdd` expanding pill (`+` → `"Thêm vào giỏ"` on hover/focus, `shape-cookie9` burst + `✓` on add, auto-reset via `onAnimationEnd`).
    - `ProductPage` & `QuickViewPanel`: secondary 2-layer grid-stacked `"Thêm vào giỏ"` → `"✓ Đã thêm"` button beside primary `"Hỏi qua Zalo"`.
    - `RoomPage`: keeps primary `"Hỏi cả N món qua Zalo"` alongside secondary `"Thêm cả M món vào giỏ"`.
  - Proved by: unit tests (`apps/web/src/lib/__tests__/cart.test.ts`, `apps/web/src/features/cart/__tests__/format.test.ts`, `packages/db/src/__tests__/shop.test.ts`), `apps/web/e2e/cart.spec.ts`, `apps/web/e2e/rooms.spec.ts`, and `apps/web/e2e/shell.spec.ts`.
- **R7 — Performance, CLS & no-JS budgets:** All 7 storefront pages stay `<= 230_000` bytes compressed first-load JS+CSS (`SearchDialog`, `CartDrawer`, `ProductsNav`, `MobileMenuDrawer`, `motion` `domMax`, and product-page below-the-fold `Related` + `ShopPromises` are code-split while keeping `Related`, `ShopPromises`, and `QuickAsk` in SSR HTML; `notify()` lazy-loads `Toaster`). `layout-shift.spec.ts`, `layout.spec.ts`, and `no-script.spec.ts` pass.
  - Proved by: `apps/web/e2e/weight.spec.ts`, `apps/web/e2e/layout-shift.spec.ts`, `apps/web/e2e/layout.spec.ts`, and `apps/web/e2e/no-script.spec.ts`.

## Design & Safety

- **No untrusted client pricing:** Cart persists only integer IDs and quantities in `localStorage`. Every price, discount, stock state, and visibility check comes live from Postgres (`packages/db`).
- **Hidden/unpublished data protection:** `listCartProducts` uses the exact same `isShown` predicate (`published_at IS NOT NULL AND hidden_at IS NULL`) as `listProductsById` — never leaks drafts or hidden items.
- **Core assumption:** `SearchDialog`, `CartDrawer`, and `motion` `domMax` stay behind dynamic `import()`, keeping first-load JS+CSS within `230_000` bytes (`weight.spec.ts`).
- **Design-system reconciliation:** Uses shadcn's built-in `ring-1 ring-foreground/10` on overlay menus (`NavigationMenuContent`, `NavPanelContent`) to match `DialogContent` without adding custom shadows (`docs/product/design-system.md`). Solid `primary` remains reserved for the single main buying/Zalo CTA per screen; header `Zalo` uses subtle `variant="tint"`.

## Areas of concern

- `cmdk` or shadcn `command` compatibility with `@base-ui/react@^1.10.0` and React 19.3 (`unproven` — verified during `shadcn add`).
- `motion` async chunk loading under strict `Content-Security-Policy` and SSR hydration (`unproven` — verified in `weight.spec.ts`, `security.spec.ts`, and live browser console).
- `transition-discrete` exit duration on native `popover="auto"` vs `shell.spec.ts` `toBeHidden()` timing (`unproven` — verified in `shell.spec.ts`).
- Header button count at `320px` keeping `SiteBrand` on 1 line (`unproven` — verified in `shell.spec.ts`).

## Fresh read

How the reader understood it: Upgrades the storefront across five UX areas (scrollbar-gutter fix, shadcn `NavigationMenu` desktop + upgraded mobile `NavPanel`, `Kbd` + shadcn `Command` search, M3 Expressive CSS + async `LazyMotion` `domMax` motion layer, colored header `Zalo` pill, and a client-side `localStorage` Cart-to-Zalo drawer priced live from Postgres).

`Points: 15, used: 15` — every point addressed directly in the tightened requirements above:

1. `scrollbar-gutter` global impact noted & verified via `layout.spec.ts`.
2. `shell.spec.ts` landmark/`data-slot=nav-panel-content` offset, nested `<nav>`, `forced-colors`/`prefers-contrast`, and `transition-discrete` timing all pinned.
3. `ButtonLink variant="tint"` tokens & contrast verified + solid `primary` preserved for main CTA.
4. `Command` preserves `role="searchbox"`, `<a href>`, `role="listitem"`, arrow-key selection, and `Enter` rules.
5. `<Kbd>` gets `aria-hidden="true"` + `max-xl:hidden` + fixed width slot, and `Ctrl+K` guards against open dialogs/inputs/chunk errors.
6. Concrete motion curves, `not-data-disabled:`, `@keyframes` reduced-motion stop, and existing `ProductTile` hover lift noted.
7. `motion` package, async failure fallback, `RoomStage` `aria-hidden` exiting clone, and `SectionChoice` clover compatibility specified.
8. `AskOnZalo` swaps only on `isCopied === true`, cleans timer, keeps width & accessible name.
9. Bản 1 Req 3 amendment explicitly stated; `RoomPage` keeps `"Hỏi cả N món qua Zalo"` alongside secondary `"Thêm cả M món vào giỏ"`.
10. `ProductCard` `+` button uses `sizeId: null` resolved server-side to default/first available variant.
11. Cart `localStorage` schema allows `colourId: null` & `sizeId: null`, deduplicates, caps 50 lines / 99 qty, handles `SecurityError` + cross-tab + Undo toast.
12. Hidden/removed/sold-out cart line behavior + `CountBadge` hydration-mount bump suppression pinned.
13. `320px` header check, mobile menu cart button (JS-only), `progress.tsx` `@source not` note, `freeShippingFrom === 0`, chunk failure fallback, and empty state pinned.
14. `listCartProducts` DB helper & strict Zod schema specified.
15. Intent #6 answered and recorded; `design-system.md` overlay ring reconciled.

What the spec adds to the request: Amends Bản 1 Req 3 (adding secondary cart buttons while keeping Zalo buttons) and adds strict client-side Cart-to-Zalo schema, Undo toast, and `Ctrl+K` guards to protect existing accessibility and test contracts.
