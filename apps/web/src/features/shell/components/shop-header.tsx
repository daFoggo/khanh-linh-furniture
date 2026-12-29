import { IconHeart, IconSearch } from "@tabler/icons-react"
import { Link, useLocation } from "@tanstack/react-router"
import { ButtonLink } from "@workspace/ui/components/button"
import {
  NavPanel,
  NavPanelContent,
  NavPanelTrigger,
} from "@workspace/ui/components/nav-panel"
import {
  SiteBrand,
  SiteHeader,
  SiteHeaderActions,
  SiteNav,
  SiteNavLink,
} from "@workspace/ui/components/site-header"

import { env } from "@/env"
import { m } from "@/paraglide/messages"
import {
  everything,
  help,
  onSale,
  rooms,
  saved,
  search,
  zalo,
} from "../addresses"
import type { Shell } from "../queries"
import { Kinds } from "./kinds"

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
      <SiteNavLink className={className} render={<Link {...help()} />}>
        {m.nav_help()}
      </SiteNavLink>
    </>
  )
}

export function ShopHeader({ shell }: { shell: Shell }) {
  const isAmongKinds = useLocation({
    select: ({ pathname }) =>
      /^\/danh-muc(?!\/dang-giam)(\/|$)/.test(pathname) || undefined,
  })
  const hasKinds = shell.productCount > 0
  return (
    <SiteHeader>
      <SiteBrand render={<Link to="/" />}>{env.VITE_APP_TITLE}</SiteBrand>
      <SiteNav aria-label={m.nav_label()}>
        <NavPanel>
          <NavPanelTrigger className="lg:hidden">
            {m.nav_menu()}
          </NavPanelTrigger>
          {hasKinds && (
            <NavPanelTrigger
              aria-current={isAmongKinds}
              className="max-lg:hidden"
            >
              {m.nav_products()}
            </NavPanelTrigger>
          )}
          <NavPanelContent>
            <Kinds shell={shell} />
            <div className="flex flex-col items-start gap-1 pt-4 lg:hidden">
              <Pages />
              <SiteNavLink render={<Link {...saved} />}>
                {m.nav_saved()}
              </SiteNavLink>
              <SiteNavLink render={<Link {...zalo(shell.seller.zalo)} />}>
                {m.nav_zalo()}
              </SiteNavLink>
            </div>
          </NavPanelContent>
        </NavPanel>
        {!hasKinds && (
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
        <ButtonLink
          variant="ghost"
          size="icon-sm"
          aria-label={m.nav_search()}
          render={<Link {...search} />}
        >
          <IconSearch aria-hidden="true" />
        </ButtonLink>
        <SiteNavLink
          className="max-lg:hidden"
          render={<Link {...zalo(shell.seller.zalo)} />}
        >
          {m.nav_zalo()}
        </SiteNavLink>
        <ButtonLink
          variant="ghost"
          size="icon-sm"
          className="max-xs:hidden"
          aria-label={m.nav_saved()}
          render={<Link {...saved} />}
        >
          <IconHeart aria-hidden="true" />
        </ButtonLink>
      </SiteHeaderActions>
    </SiteHeader>
  )
}
