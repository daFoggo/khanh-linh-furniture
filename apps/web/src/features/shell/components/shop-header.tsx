import { IconChevronDown, IconHeart, IconMenu2 } from "@tabler/icons-react"
import { Link, useHydrated, useLocation } from "@tanstack/react-router"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { CountBadge } from "@workspace/ui/components/count-badge"
import {
  NavPanel,
  NavPanelContent,
  NavPanelTrigger,
} from "@workspace/ui/components/nav-panel"
import {
  SiteBrand,
  SiteBrandName,
  SiteHeader,
  SiteHeaderActions,
  SiteNav,
  SiteNavLink,
  siteNavLinkVariants,
} from "@workspace/ui/components/site-header"
import { cn } from "@workspace/ui/lib/utils"
import { useRef, useState } from "react"
import type { ReactNode } from "react"

import { ZaloIcon } from "@/components/zalo-icon"
import { env } from "@/env"
import {
  articles,
  everything,
  help,
  onSale,
  rooms,
  saved,
  zalo,
} from "@/lib/addresses"
import { notify } from "@/lib/notify"
import { useSaved } from "@/lib/saved"
import { m } from "@/paraglide/messages"
import type { Shell } from "../queries"
import { Kinds } from "./kinds"
import type { MobileMenuDrawer } from "./mobile-menu-drawer"
import type { ProductsNav } from "./products-nav"

const loadProductsNav = () => import("./products-nav")
const warmProductsNav = () => {
  loadProductsNav().catch(() => {})
}

const loadMobileMenu = () => import("./mobile-menu-drawer")
const warmMobileMenu = () => {
  loadMobileMenu().catch(() => {})
}

function Pages({ className }: { className?: string }) {
  return (
    <>
      <SiteNavLink className={className} render={<Link {...rooms} />}>
        {m.nav_rooms()}
      </SiteNavLink>
      <SiteNavLink
        emphasis="accent"
        className={className}
        render={<Link {...onSale} />}
      >
        {m.nav_on_sale()}
      </SiteNavLink>
      <SiteNavLink
        className={className}
        render={<Link {...articles} activeOptions={{ exact: false }} />}
      >
        {m.articles_title()}
      </SiteNavLink>
      <SiteNavLink className={className} render={<Link {...help()} />}>
        {m.nav_help()}
      </SiteNavLink>
    </>
  )
}

function SavedLink() {
  const { count } = useSaved()
  return (
    <ButtonLink
      variant="ghost"
      size="icon-sm"
      className="max-xs:hidden"
      aria-label={count > 0 ? m.saved_count({ count }) : m.nav_saved()}
      render={<Link {...saved} />}
    >
      <IconHeart aria-hidden="true" />
      {count > 0 && <CountBadge variant="like">{count}</CountBadge>}
    </ButtonLink>
  )
}

export function ShopHeader({
  shell,
  search,
  cart,
}: {
  shell: Shell
  search: ReactNode
  cart?: ReactNode
}) {
  const headerRef = useRef<HTMLElement>(null)
  const portalRef = useRef<HTMLDivElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const pointerOnProducts = useRef(false)
  const [desktopNav, setDesktopNav] = useState<{
    Part: typeof ProductsNav
    value: string | null
    autoFocusTrigger: boolean
  }>()
  const [mobileMenu, setMobileMenu] = useState<{
    Part: typeof MobileMenuDrawer
    isOpen: boolean
  }>()
  const isAmongKinds = useLocation({
    select: ({ pathname }) =>
      /^\/danh-muc(?!\/dang-giam)(\/|$)/.test(pathname) || undefined,
  })
  const hydrated = useHydrated()
  const hasKinds = shell.productCount > 0

  const openDesktopNav = async (via: "hover" | "click") => {
    try {
      const { ProductsNav: Part } = await loadProductsNav()
      setDesktopNav({
        Part,
        value: via === "click" || pointerOnProducts.current ? "products" : null,
        autoFocusTrigger: via === "click",
      })
    } catch {
      void notify({ title: m.error_offline_title() })
    }
  }

  const openMobileMenu = async () => {
    try {
      const { MobileMenuDrawer: Part } = await loadMobileMenu()
      setMobileMenu({ Part, isOpen: true })
    } catch {
      void notify({ title: m.error_offline_title() })
    }
  }

  return (
    <SiteHeader ref={headerRef}>
      <NavPanel className="lg:hidden">
        <NavPanelTrigger
          ref={menuButtonRef}
          size="icon-sm"
          className="-ml-2.5 lg:hidden"
          aria-label={m.nav_menu()}
          aria-expanded={mobileMenu?.isOpen ?? false}
          {...(hydrated ? { popoverTarget: undefined } : {})}
          onPointerEnter={warmMobileMenu}
          onFocus={warmMobileMenu}
          onClick={(event) => {
            event.preventDefault()
            void openMobileMenu()
          }}
        >
          <IconMenu2 aria-hidden="true" />
        </NavPanelTrigger>
        {!hydrated && (
          <NavPanelContent className="lg:hidden">
            <Kinds shell={shell} />
            <div className="flex flex-col items-start gap-1 pt-4">
              <Pages />
              <SiteNavLink render={<Link {...saved} />}>
                {m.nav_saved()}
              </SiteNavLink>
              <SiteNavLink render={<Link {...zalo(shell.seller.zalo)} />}>
                {m.nav_zalo()}
              </SiteNavLink>
            </div>
          </NavPanelContent>
        )}
      </NavPanel>
      {mobileMenu && (
        <mobileMenu.Part
          shell={shell}
          isOpen={mobileMenu.isOpen}
          onOpenChange={(isOpen) => setMobileMenu({ ...mobileMenu, isOpen })}
          opener={menuButtonRef}
        />
      )}
      <SiteBrand render={<Link to="/" />}>
        <SiteBrandName>{env.VITE_APP_TITLE}</SiteBrandName>
      </SiteBrand>
      <SiteNav aria-label={m.nav_label()} className="max-lg:hidden">
        {hasKinds ? (
          desktopNav ? (
            <desktopNav.Part
              shell={shell}
              headerRef={headerRef}
              portalRef={portalRef}
              isAmongKinds={isAmongKinds}
              value={desktopNav.value}
              autoFocusTrigger={desktopNav.autoFocusTrigger}
              onValueChange={(value) =>
                setDesktopNav({
                  ...desktopNav,
                  value,
                  autoFocusTrigger: false,
                })
              }
            />
          ) : (
            <Button
              variant="ghost"
              size="sm"
              aria-current={isAmongKinds}
              aria-expanded={false}
              className={cn(siteNavLinkVariants(), "max-lg:hidden")}
              onPointerEnter={() => {
                pointerOnProducts.current = true
                void openDesktopNav("hover")
              }}
              onPointerLeave={() => {
                pointerOnProducts.current = false
              }}
              onFocus={warmProductsNav}
              onClick={() => void openDesktopNav("click")}
            >
              {m.nav_products()}
              <IconChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 transition-[rotate] duration-300 ease-bouncy"
              />
            </Button>
          )
        ) : (
          <SiteNavLink
            className="max-lg:hidden"
            render={<Link {...everything} />}
          >
            {m.nav_products()}
          </SiteNavLink>
        )}
        <Pages className="max-lg:hidden" />
      </SiteNav>
      <SiteHeaderActions>
        {search}
        <ButtonLink
          variant="tint"
          size="icon-sm"
          className="lg:hidden"
          aria-label={m.nav_zalo()}
          render={<Link {...zalo(shell.seller.zalo)} />}
        >
          <ZaloIcon />
        </ButtonLink>
        <ButtonLink
          variant="tint"
          size="default"
          className="min-w-28 max-lg:hidden"
          render={<Link {...zalo(shell.seller.zalo)} />}
        >
          <ZaloIcon />
          {m.nav_zalo()}
        </ButtonLink>
        <SavedLink />
        {cart}
      </SiteHeaderActions>
      <div
        ref={portalRef}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0"
      />
    </SiteHeader>
  )
}
