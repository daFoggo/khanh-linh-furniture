import { IconChevronDown } from "@tabler/icons-react"
import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { siteNavLinkVariants } from "@workspace/ui/components/site-header"
import { cn } from "@workspace/ui/lib/utils"

const NavPanelId = React.createContext<string | undefined>(undefined)

const close = (panel: Element | null) => {
  if (panel instanceof HTMLElement) panel.hidePopover()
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
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "variant" | "size">) {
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
      {children}
      <IconChevronDown
        aria-hidden="true"
        className="transition-[rotate] duration-200 group-has-[:popover-open]/nav-panel:rotate-180"
      />
    </Button>
  )
}

/* It is as wide as the page and hangs under its button. A browser that cannot tie the two hangs it under the header. */
function NavPanelContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      popover="auto"
      id={React.use(NavPanelId)}
      data-slot="nav-panel-content"
      onClick={({ currentTarget, target }) => {
        if (target instanceof Element && target.closest("a"))
          close(currentTarget)
      }}
      className={cn(
        "inset-x-pad top-head bottom-auto m-0 h-fit max-h-[calc(100svh-2*var(--head))] w-auto justify-self-stretch overflow-y-auto overscroll-contain rounded-card border border-transparent bg-popover p-inset text-popover-foreground shadow-2xl transition-opacity duration-150 corner supports-[position-area:bottom]:top-gap supports-[position-area:bottom]:max-h-[calc(100%-2*var(--gap))] supports-[position-area:bottom]:[position-area:bottom_span-all] starting:open:opacity-0",
        className
      )}
      {...props}
    />
  )
}

export { NavPanel, NavPanelTrigger, NavPanelContent }
