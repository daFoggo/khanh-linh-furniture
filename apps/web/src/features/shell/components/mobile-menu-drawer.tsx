import { Link } from "@tanstack/react-router"
import { ButtonLink } from "@workspace/ui/components/button"
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import {
  SiteBrandName,
  SiteNavLink,
} from "@workspace/ui/components/site-header"
import type { RefObject } from "react"

import { ZaloIcon } from "@/components/zalo-icon"
import { env } from "@/env"
import { articles, help, onSale, rooms, saved, zalo } from "@/lib/addresses"
import { m } from "@/paraglide/messages"
import type { Shell } from "../queries"
import { Kinds } from "./kinds"

export function MobileMenuDrawer({
  shell,
  isOpen,
  onOpenChange,
  opener,
}: {
  shell: Shell
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  opener: RefObject<HTMLButtonElement | null>
}) {
  const close = () => onOpenChange(false)
  return (
    <Drawer
      swipeDirection="down"
      showSwipeHandle
      open={isOpen}
      onOpenChange={onOpenChange}
    >
      <DrawerContent variant="floating" finalFocus={opener}>
        <DrawerHeader>
          <DrawerTitle>
            <SiteBrandName>{env.VITE_APP_TITLE}</SiteBrandName>
          </DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <div className="flex flex-col gap-4 px-2 md:px-0">
            <Kinds shell={shell} onPick={close} />
            <div className="flex flex-col items-start gap-1 pt-2">
              <SiteNavLink render={<Link {...rooms} />} onClick={close}>
                {m.nav_rooms()}
              </SiteNavLink>
              <SiteNavLink
                emphasis="accent"
                render={<Link {...onSale} />}
                onClick={close}
              >
                {m.nav_on_sale()}
              </SiteNavLink>
              <SiteNavLink
                render={<Link {...articles} activeOptions={{ exact: false }} />}
                onClick={close}
              >
                {m.articles_title()}
              </SiteNavLink>
              <SiteNavLink render={<Link {...help()} />} onClick={close}>
                {m.nav_help()}
              </SiteNavLink>
              <SiteNavLink render={<Link {...saved} />} onClick={close}>
                {m.nav_saved()}
              </SiteNavLink>
            </div>
            <ButtonLink
              variant="tint"
              size="default"
              className="w-full"
              render={<Link {...zalo(shell.seller.zalo)} />}
              onClick={close}
            >
              <ZaloIcon />
              {m.nav_zalo()}
            </ButtonLink>
          </div>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  )
}
