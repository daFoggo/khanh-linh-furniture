import { IconChevronDown } from "@tabler/icons-react"
import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import {
  boldWidth,
  siteNavLinkVariants,
} from "@workspace/ui/components/site-header"
import { cn } from "@workspace/ui/lib/utils"

const NavPanelId = React.createContext<string | undefined>(undefined)

const close = (panel: Element | null) => {
  if (panel instanceof HTMLElement) panel.hidePopover()
}

/* For a browser that cannot tie the panel to the header: the header may stand under a notice, and moves while the page scrolls. */
const hangUnderHeader = (panel: HTMLElement | null) => {
  const header = panel?.closest("[data-slot=site-header]")
  if (!panel || !header || CSS.supports("position-area: bottom")) return
  const stop = new AbortController()
  const place = () => {
    const bottom = Math.max(0, header.getBoundingClientRect().bottom)
    panel.style.setProperty("--under-header", `${bottom}px`)
  }
  panel.addEventListener("beforetoggle", place, stop)
  window.addEventListener("scroll", place, stop)
  window.addEventListener("resize", place, stop)
  return () => stop.abort()
}

/* A button in the header with a panel of links under it. The browser opens it, closes it on Escape and on a press outside, and does so without JavaScript. This part closes it when the focus moves on. */
function NavPanel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <NavPanelId value={React.useId()}>
      <div
        data-slot="nav-panel"
        className={cn("group/nav-panel contents", className)}
        onBlur={({ currentTarget, relatedTarget }) => {
          if (relatedTarget && !currentTarget.contains(relatedTarget))
            close(currentTarget.querySelector("[popover]"))
        }}
        {...props}
      />
    </NavPanelId>
  )
}

function NavPanelTrigger({
  className,
  size = "sm",
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "variant" | "size"> & {
  size?: "sm" | "icon-sm"
}) {
  if (size === "icon-sm") {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        popoverTarget={React.use(NavPanelId)}
        data-slot="nav-panel-trigger"
        className={cn(
          "group-has-[:popover-open]/nav-panel:bg-muted",
          className
        )}
        {...props}
      >
        {children}
      </Button>
    )
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      popoverTarget={React.use(NavPanelId)}
      data-slot="nav-panel-trigger"
      className={cn(
        siteNavLinkVariants(),
        "group-has-[:popover-open]/nav-panel:bg-muted",
        className
      )}
      {...props}
    >
      <span
        className={cn("inline-flex", boldWidth)}
        data-label={typeof children === "string" ? children : undefined}
      >
        {children}
      </span>
      <IconChevronDown
        aria-hidden="true"
        className="transition-[rotate] duration-200 group-has-[:popover-open]/nav-panel:rotate-180"
      />
    </Button>
  )
}

/* It is as wide as the page and hangs under the header, however high that is. A browser that cannot tie the two is told where the header ends; without JavaScript too, as if nothing stood above the header. */
function NavPanelContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      ref={hangUnderHeader}
      popover="auto"
      id={React.use(NavPanelId)}
      data-slot="nav-panel-content"
      onClick={({ currentTarget, target }) => {
        if (target instanceof Element && target.closest("a"))
          close(currentTarget)
      }}
      className={cn(
        "inset-x-pad top-(--under-header,var(--head)) bottom-auto m-0 h-fit max-h-[calc(100svh-var(--under-header,var(--head))-var(--gap))] w-auto -translate-y-2 justify-self-stretch overflow-y-auto overscroll-contain rounded-card border border-transparent bg-muted p-inset text-foreground opacity-0 transition-[opacity,translate,display,overlay] transition-discrete duration-150 ease-out [position-anchor:--site-header] corner open:translate-y-0 open:opacity-100 open:duration-300 open:ease-expressive supports-[position-area:bottom]:top-1.5 supports-[position-area:bottom]:max-h-[calc(100%-var(--gap)-var(--spacing)*1.5)] supports-[position-area:bottom]:[position-area:bottom_span-all] starting:open:-translate-y-2 starting:open:opacity-0",
        className
      )}
      {...props}
    />
  )
}

export { NavPanel, NavPanelTrigger, NavPanelContent }
