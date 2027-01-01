import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"
import { IconChevronRight } from "@tabler/icons-react"

function ItemGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="list"
      data-slot="item-group"
      className={cn("group/item-group -mx-3 flex flex-col", className)}
      {...props}
    />
  )
}

/* `lg` is for the shop: a product with its photo and its price. */
function Item({
  className,
  size = "default",
  render,
  ...props
}: useRender.ComponentProps<"div"> & { size?: "default" | "lg" }) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "group/item flex w-full flex-wrap items-center gap-4 rounded-xl p-3 text-sm transition-colors duration-100 focus-visible:-outline-offset-2 data-[selected=true]:bg-field [a]:hover:bg-field [a]:focus-visible:bg-field",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "item", size },
  })
}

function ItemGroupItem(props: React.ComponentProps<typeof Item>) {
  return <Item role="listitem" {...props} />
}

/* A list of ways to go on: each row is one link. */
function ItemLinks({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="item-links"
      className={cn(
        "-mx-3 flex flex-col in-data-[slot=card-content]:-my-3",
        className
      )}
      {...props}
    />
  )
}

function ItemLink({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Item>) {
  return (
    <li>
      <Item className={cn("flex-nowrap", className)} {...props}>
        {children}
        <ItemActions>
          <IconChevronRight aria-hidden="true" />
        </ItemActions>
      </Item>
    </li>
  )
}

const itemMediaVariants = cva(
  "flex shrink-0 items-center justify-center gap-2 group-has-data-[slot=item-description]/item:translate-y-0.5 group-has-data-[slot=item-description]/item:self-start [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        icon: "[&_svg:not([class*='size-'])]:size-4",
        tile: "size-8 self-center! rounded-lg bg-field group-has-data-[slot=item-description]/item:translate-y-0 [&_svg:not([class*='size-'])]:size-4",
        /* why: for a `Cutout` or a `Photo`, which measure the box they stand in */
        photo:
          "[container-type:size] size-16 self-center! overflow-hidden rounded-xl bg-tone",
        image:
          "size-10 overflow-hidden rounded-sm [&_img]:size-full [&_img]:object-cover",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function ItemMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof itemMediaVariants>) {
  return (
    <div
      data-slot="item-media"
      data-variant={variant}
      className={cn(itemMediaVariants({ variant, className }))}
      {...props}
    />
  )
}

function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-content"
      className={cn(
        "flex flex-1 basis-40 flex-col gap-1 wrap-anywhere [&+[data-slot=item-content]]:flex-none",
        className
      )}
      {...props}
    />
  )
}

function ItemTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-title"
      className={cn(
        "flex w-fit flex-wrap items-center gap-2 text-sm leading-snug font-medium underline-offset-4 group-data-[size=lg]/item:text-base group-data-[size=lg]/item:font-semibold",
        className
      )}
      {...props}
    />
  )
}

function ItemDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="item-description"
      className={cn(
        "text-left text-sm leading-normal font-normal text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className
      )}
      {...props}
    />
  )
}

function ItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-actions"
      className={cn(
        "flex items-center gap-2 [&>svg]:size-4 [&>svg]:text-muted-foreground [&>svg]:transition-[translate] [&>svg]:duration-200 motion-safe:in-[a:hover]:[&>svg]:translate-x-1",
        className
      )}
      {...props}
    />
  )
}

function ItemHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-header"
      className={cn(
        "flex basis-full items-center justify-between gap-2",
        className
      )}
      {...props}
    />
  )
}

function ItemFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-footer"
      className={cn(
        "flex basis-full items-center justify-between gap-2",
        className
      )}
      {...props}
    />
  )
}

export {
  Item,
  ItemMedia,
  ItemContent,
  ItemActions,
  ItemGroup,
  ItemGroupItem,
  ItemLink,
  ItemLinks,
  ItemTitle,
  ItemDescription,
  ItemHeader,
  ItemFooter,
}
