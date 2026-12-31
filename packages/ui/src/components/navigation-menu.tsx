import { NavigationMenu as NavigationMenuPrimitive } from "@base-ui/react/navigation-menu"
import { IconChevronDown } from "@tabler/icons-react"
import { cva } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

function NavigationMenu({
  align = "start",
  className,
  children,
  positionerClassName,
  popupClassName,
  portalContainer,
  sideOffset = 6,
  anchor,
  ...props
}: NavigationMenuPrimitive.Root.Props &
  Pick<
    NavigationMenuPrimitive.Positioner.Props,
    "align" | "sideOffset" | "anchor"
  > & {
    positionerClassName?: string
    popupClassName?: string
    portalContainer?: React.ComponentProps<
      typeof NavigationMenuPrimitive.Portal
    >["container"]
  }) {
  return (
    <NavigationMenuPrimitive.Root
      data-slot="navigation-menu"
      className={cn(
        "group/navigation-menu relative flex max-w-max items-center",
        className
      )}
      {...props}
    >
      {children}
      <NavigationMenuPositioner
        align={align}
        sideOffset={sideOffset}
        anchor={anchor}
        portalContainer={portalContainer}
        className={positionerClassName}
        popupClassName={popupClassName}
      />
    </NavigationMenuPrimitive.Root>
  )
}

function NavigationMenuList({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof NavigationMenuPrimitive.List>) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      className={cn("group flex list-none items-center gap-1", className)}
      {...props}
    />
  )
}

function NavigationMenuItem({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof NavigationMenuPrimitive.Item>) {
  return (
    <NavigationMenuPrimitive.Item
      data-slot="navigation-menu-item"
      className={cn("relative", className)}
      {...props}
    />
  )
}

const navigationMenuTriggerStyle = cva(
  "group/navigation-menu-trigger relative inline-flex control-sm max-w-max items-center justify-center gap-1.5 rounded-control border border-transparent px-3 text-base/snug font-medium outline-offset-2 select-none transition-control hover:bg-field focus-visible:outline-2 focus-visible:outline-ring active:bg-field-hover data-popup-open:bg-muted motion-safe:not-data-disabled:active:scale-[0.96] md:px-4 chosen:bg-inverse chosen:font-semibold chosen:text-inverse-foreground chosen:hover:bg-inverse-hover"
)

function NavigationMenuTrigger({
  className,
  children,
  ...props
}: NavigationMenuPrimitive.Trigger.Props) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      className={cn(navigationMenuTriggerStyle(), className)}
      {...props}
    >
      {children}
      <IconChevronDown
        className="size-4 shrink-0 transition-[rotate] duration-300 ease-bouncy group-data-popup-open/navigation-menu-trigger:rotate-180"
        aria-hidden="true"
      />
    </NavigationMenuPrimitive.Trigger>
  )
}

function NavigationMenuContent({
  className,
  ...props
}: NavigationMenuPrimitive.Content.Props) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      className={cn("h-full w-auto p-inset", className)}
      {...props}
    />
  )
}

function NavigationMenuPositioner({
  className,
  popupClassName,
  portalContainer,
  side = "bottom",
  sideOffset = 8,
  align = "start",
  alignOffset = 0,
  ...props
}: NavigationMenuPrimitive.Positioner.Props & {
  popupClassName?: string
  portalContainer?: React.ComponentProps<
    typeof NavigationMenuPrimitive.Portal
  >["container"]
}) {
  return (
    <NavigationMenuPrimitive.Portal container={portalContainer}>
      <NavigationMenuPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        className={cn(
          "pointer-events-auto isolate z-50 outline-none",
          className
        )}
        {...props}
      >
        <NavigationMenuPrimitive.Popup
          data-slot="navigation-menu-popup"
          className={cn(
            "relative origin-(--transform-origin) overflow-hidden rounded-card bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 transition-[opacity,scale,translate] duration-250 ease-expressive outline-none corner data-ending-style:-translate-y-1 data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-ending-style:duration-150 data-ending-style:ease-out data-starting-style:-translate-y-2 data-starting-style:scale-[0.97] data-starting-style:opacity-0",
            popupClassName
          )}
        >
          <NavigationMenuPrimitive.Viewport className="relative size-full overflow-hidden" />
        </NavigationMenuPrimitive.Popup>
      </NavigationMenuPrimitive.Positioner>
    </NavigationMenuPrimitive.Portal>
  )
}

function NavigationMenuLink({
  className,
  ...props
}: NavigationMenuPrimitive.Link.Props) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={cn(
        "flex items-center gap-2 rounded-tile p-2 text-sm outline-offset-2 transition-control hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring data-active:bg-muted",
        className
      )}
      {...props}
    />
  )
}

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
  NavigationMenuPositioner,
}
