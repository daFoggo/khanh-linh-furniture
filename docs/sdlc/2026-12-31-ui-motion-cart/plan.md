# Plan: Material 3 Expressive Motion, NavigationMenu, Command/Kbd Search, Zalo Header Color & Cart-to-Zalo

Base: `fba0cc586815d9cd0a875548341f13795cb4778c` (`chang-3`, pending CI on PR #23)
Branch: `ui-motion-cart`

## Tasks & Order

1. **Bug fix — Scrollbar-gutter stability (R1)**
   - Files: `apps/web/e2e/search.spec.ts`, `packages/ui/src/styles/globals.css`.
   - Test first: Add e2e test asserting `scrollbarGutter === "stable"` and `0px` viewport/card width delta on `/danh-muc` at `1440×900` when opening `SearchDialog`. Confirm FAIL, run `fix on`, add `scrollbar-gutter: stable;` scoped to `html.scroll-pt-head:has([data-slot="site-header"])` at `>= lg` in `globals.css` (leaving mobile, dashboard drawers, and gallery untouched), run `pnpm --filter @workspace/ui tables`, confirm PASS, run `fix off`.
   - Rules: `docs/ui.md`, `better-layout`.

2. **Material 3 Expressive & prototype motion system (R5)**
   - Install `motion` in `apps/web`.
   - Files:
     - `packages/ui/src/styles/globals.css` (`--ease-expressive`, `@keyframes count-bump`, `@keyframes room-swap`, `@keyframes add-burst`, `@keyframes added-hold`, `forced-colors` / `prefers-contrast` for `navigation-menu-content` & `navigation-menu-popup`, `site-brand-dot` morph to `shape-flower`, upgraded `transition-control`).
     - `packages/ui/src/components/button.tsx` (`variant="tint"`, tactile `motion-safe:not-data-disabled:active:scale-[0.96]`, `repeat` opt-out for `-`/`+` repeat-tap buttons).
     - `packages/ui/src/components/dialog.tsx` (`200ms` overlay, `300ms` expressive enter / `200ms` exit, `zoom-in-98` / `zoom-out-98`).
     - `packages/ui/src/components/site-header.tsx` (`group/site-brand` + smooth dot transition).
     - `packages/ui/src/components/count-badge.tsx` (entrance + `motion-safe:` bump animation suppressed on SSR/hydration mount).
     - `packages/ui/src/components/disclosure.tsx` (`300ms` expressive + bouncy icon rotate).
     - `packages/ui/src/components/product-tile.tsx` (`300ms` bouncy cutout lift, `200ms` actions fade, `ProductTileAdd` expanding pill + `shape-cookie9` burst).
     - `packages/ui/src/components/photo.tsx` + `apps/web/src/components/product-photo.tsx` + `apps/web/src/features/home/components/home-top.tsx` (`variant="plain"` removing resting 1px outline on hero lead photo).
     - `packages/ui/src/components/feature.tsx` + `packages/ui/src/components/shape-nav.tsx` + `apps/web/src/components/shop-promises.tsx` + `apps/web/src/features/product/components/product-page.tsx` (prototype hero hover zoom/lift/tone deepen, category cutout lift, `"Trước khi bạn mua"` shape morph + counter-rotating icon + bouncy arrow, back chevron slide).
     - `apps/web/src/components/ask-on-zalo.tsx` (2-layer `Đã chép` swap on `isCopied === true`, preserved width & `NoteStatus`).
     - `apps/web/src/components/motion-features.ts`, `apps/web/src/components/motion-provider.tsx` (async `LazyMotion strict` `domMax` + `MotionConfig reducedMotion="user"`, mounted inside lazy `CartDrawer`).
     - `apps/web/src/features/home/components/room-stage.tsx` (CSS `room-swap` gated on post-mount room switches alongside `SectionChoice`'s bouncy clover).
   - Verification: `packages/ui` tests & gallery e2e, `apps/web/e2e/home.spec.ts`, `apps/web/e2e/zalo.spec.ts`, `apps/web/e2e/security.spec.ts`.
   - Rules: `better-motion`, `shadcn`, `docs/product/design-system.md`.

3. **Shadcn `NavigationMenu`, Vaul-style mobile menu drawer, and header `Zalo` pill (R2, R3)**
   - Run `pnpm dlx shadcn@latest add navigation-menu -c packages/ui`.
   - Files:
     - `packages/ui/src/components/navigation-menu.tsx` (Base UI `data-popup-open`, `shadow-md ring-1 ring-foreground/10`, `transition-[opacity,scale,translate] duration-250 ease-expressive` / `150ms ease-out`).
     - `packages/ui/src/components/nav-panel.tsx` (keeps `bg-muted` with zero line/shadow for `!hydrated` mobile no-JS fallback, M3 slide/fade/exit via `@starting-style` + `transition-discrete`).
     - `packages/ui/src/components/drawer.tsx` (adds `variant?: "edge" | "floating"`, keeping default `"edge"` for dashboard drawers).
     - `apps/web/src/features/shell/components/products-nav.tsx` (lazy desktop `NavigationMenu` using out-of-flow `portalRef`).
     - `apps/web/src/features/shell/components/mobile-menu-drawer.tsx` (lazy Vaul-style floating bottom sheet with swipe handle, `Kinds` `onPick`, inner `px-2 md:px-0` matching `NavPanelContent` column counts, secondary links, mobile cart button, bottom tinted `Zalo`).
     - `apps/web/src/features/shell/components/kinds.tsx` (optional `onPick` prop).
     - `apps/web/src/features/shell/components/shop-header.tsx` (out-of-flow `portalRef`, matched placeholder trigger width, hover opens desktop menu, `Zalo` `ButtonLink variant="tint" size="default" min-w-28`, `<NavPanelTrigger>` kept mounted across hydration with `!hydrated` `NavPanelContent` + hydrated `MobileMenuDrawer`).
   - Verification: `apps/web/e2e/shell.spec.ts` (including 0px hover shift, no-JS, hydrated floating mobile drawer, lazy photos).
   - Rules: `shadcn`, `ui-flow`, `better-accessibility`.

4. **Shadcn `Command` + `Kbd` search (R4)**
   - Run `pnpm dlx shadcn@latest add kbd command -c packages/ui`.
   - Files:
     - `packages/ui/src/components/kbd.tsx`, `packages/ui/src/components/command.tsx` (cleaned for `vp check`, trimmed unused `CommandDialog` / utilities).
     - `apps/web/src/features/search/components/search-box.tsx` (`<Kbd aria-hidden="true" className="ml-auto w-11 justify-center max-xl:hidden">`, `aria-label={m.nav_search()}`, global `Ctrl+K` / `⌘K` shortcut with guards).
     - `apps/web/src/features/search/components/search-dialog.tsx`, `apps/web/src/features/search/components/suggestion-list.tsx` (`Command` composition preserving `role="searchbox"`, `<a href>`, `role="listitem"`, arrow-key highlight navigation, `Enter` opens selected link or submits `/tim-kiem?q=...`).
   - Verification: `apps/web/e2e/search.spec.ts`, `apps/web/e2e/product.spec.ts`, `apps/web/e2e/shell.spec.ts`.
   - Rules: `shadcn`, `tanstart-base`.

5. **Client-side Cart-to-Zalo drawer & product-page weight trims (R6, R7)**
   - Files:
     - `packages/db/src/shop.server.ts` + `packages/db/src/shop.ts` (`listCartProducts`, `maxCartItems`, unit test in `packages/db/src/__tests__/shop.test.ts`).
     - `apps/web/messages/vi.json` (+ `pnpm --filter web messages`).
     - `apps/web/src/lib/cart.ts` + `apps/web/src/lib/cart-write.ts` + `apps/web/src/lib/cart-actions.ts` + `apps/web/src/lib/__tests__/cart.test.ts`.
     - `apps/web/src/features/cart/{schemas.ts,server.ts,functions.ts,queries.ts,format.ts}` + `components/{cart-button.tsx,cart-drawer.tsx}` (floating variant, M3 animated free-shipping bar, `MotionProvider`) + `apps/web/src/components/add-to-cart-button.tsx` (`variant="tile"` & 2-layer `variant="button"`).
     - Wire into `_shop.tsx`, `shop-shell.tsx`, `product-card.tsx`, `product-page.tsx` (keeps `QuickAsk`, `Related`, and `ShopPromises` in SSR HTML via unconditional `<Suspense>` so SEO/no-JS get full content while all 7 pages stay `<= 230_000` B), `quick-view-panel.tsx`, `room-page.tsx`.
     - Tests: `apps/web/e2e/cart.spec.ts`, `tooling/__tests__/server-functions.test.ts` (`openFunctions`).
   - Rules: `tanstart-base`, `supabase-postgres-best-practices`, `.claude/rules/features.md`.

6. **Verification, `ui-flow` screenshots & SDLC review loop (R7)**
   - Run `pnpm --filter @workspace/ui tables`, `pnpm --filter web messages`, `pnpm check`, `pnpm knip`, `pnpm test`, `pnpm audit --prod`.
   - Run `@workspace/ui` gallery e2e (`chromium`) and 14 `apps/web` e2e specs (`shell`, `search`, `cart`, `zalo`, `product`, `home`, `rooms`, `saved`, `drawer`, `layout-shift`, `layout`, `weight`, `no-script`, `security`).
   - Capture screenshots from live `http://localhost:3000` (`home-1440`, `home-820`, `home-390`, `home-320`, `nav-menu-1440`, `mobile-menu-390`, `search-command-1440`, `cart-drawer-1440`, `product-1440`) and write `differences.md`.
   - Run `sdlc:reviewer` (R1 full) + `sdlc:verifier` in parallel, fix findings, run R2/R3 if needed, update `review.md`, `docs/sdlc/lessons.md`, and `.agents/skills/verify-web/SKILL.md`.
   - Final `pnpm check && pnpm knip && pnpm test && pnpm audit --prod && node tooling/check-sdlc.ts range fba0cc5`.
   - Commit cleanly on `ui-motion-cart`, fix `minimatch` (`GHSA-p9q2-3w37-w9wr`) on `chang-3` for PR #23, push `ui-motion-cart` & open PR, and keep `pnpm dev` serving `http://localhost:3000` live.
