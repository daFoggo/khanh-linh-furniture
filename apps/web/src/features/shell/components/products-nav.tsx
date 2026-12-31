import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@workspace/ui/components/navigation-menu"
import type { RefObject } from "react"
import { useRef } from "react"

import { m } from "@/paraglide/messages"
import type { Shell } from "../queries"
import { Kinds } from "./kinds"

export function ProductsNav({
  shell,
  headerRef,
  portalRef,
  isAmongKinds,
  value,
  autoFocusTrigger,
  onValueChange,
}: {
  shell: Shell
  headerRef: RefObject<HTMLElement | null>
  portalRef: RefObject<HTMLDivElement | null>
  isAmongKinds: true | undefined
  value: string | null
  autoFocusTrigger?: boolean
  onValueChange: (next: string | null) => void
}) {
  const focusedOnce = useRef(false)
  return (
    <NavigationMenu
      render={<div />}
      className="max-lg:hidden"
      value={value}
      onValueChange={(next) =>
        onValueChange(typeof next === "string" ? next : null)
      }
      anchor={headerRef}
      portalContainer={portalRef}
      delay={120}
      closeDelay={180}
      align="center"
      sideOffset={8}
      popupClassName="w-[calc(var(--anchor-width)-2*var(--pad))] max-h-[calc(100svh-var(--head)-var(--gap))] overflow-y-auto overscroll-contain"
    >
      <NavigationMenuList>
        <NavigationMenuItem value="products">
          <NavigationMenuTrigger
            ref={(node) => {
              if (node && autoFocusTrigger && !focusedOnce.current) {
                focusedOnce.current = true
                node.focus()
              }
            }}
            aria-current={isAmongKinds}
          >
            {m.nav_products()}
          </NavigationMenuTrigger>
          <NavigationMenuContent
            data-slot="nav-panel-content"
            onClick={({ target }) => {
              if (target instanceof Element && target.closest("a"))
                onValueChange(null)
            }}
          >
            <Kinds shell={shell} />
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}
