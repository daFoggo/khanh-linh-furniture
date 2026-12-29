import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

/* It stays at the top while the page scrolls, except in a low window or with large text, where it would cover too much. The app puts `scroll-pt-head` on <html>, so that nothing in focus hides under it. A `NavPanel` hangs from its lower edge. */
function SiteHeader({ className, ...props }: React.ComponentProps<"header">) {
  return (
    <header
      data-slot="site-header"
      className={cn(
        "sticky top-0 z-40 flex min-h-head flex-wrap items-center gap-x-1 border-b border-transparent bg-background px-pad [anchor-name:--site-header] [anchor-scope:--site-header] low:static",
        className
      )}
      {...props}
    />
  )
}

function SiteBrand({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          "mr-auto inline-flex control-sm max-w-max min-w-min flex-1 basis-24 items-center text-xl leading-tight font-bold tracking-tight xs:text-2xl xl:mr-8",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "site-brand" },
  })
}

/* Pass its name as `aria-label`. */
function SiteNav({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="site-nav"
      className={cn("flex min-w-0 flex-wrap items-center gap-1", className)}
      {...props}
    />
  )
}

const siteNavLinkVariants = cva(
  "px-3 text-base/snug font-medium md:px-4 chosen:rounded-control chosen:bg-inverse chosen:font-semibold chosen:text-inverse-foreground chosen:hover:bg-inverse-hover",
  {
    variants: {
      emphasis: {
        default: "",
        /* Blue is for buying and for a lower price. */
        accent: "text-primary",
      },
    },
    defaultVariants: { emphasis: "default" },
  }
)

/* The text of the open page is heavier. An unseen copy of `data-label` under it keeps that width for every link, so the row stands still from page to page. */
const boldWidth =
  "flex-col gap-0 after:invisible after:h-0 after:overflow-hidden after:font-semibold after:content-[attr(data-label)]"

/* `aria-current` marks the page that is open. */
function SiteNavLink({
  className,
  emphasis,
  render,
  children,
  ...props
}: useRender.ComponentProps<"a"> & VariantProps<typeof siteNavLinkVariants>) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          siteNavLinkVariants({ emphasis }),
          boldWidth,
          className
        ),
        children,
      },
      props
    ),
    render,
    state: {
      slot: "site-nav-link",
      label: typeof children === "string" && children,
    },
  })
}

function SiteHeaderActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="site-header-actions"
      className={cn("flex items-center gap-1 xl:ml-auto", className)}
      {...props}
    />
  )
}

export {
  SiteHeader,
  SiteBrand,
  SiteNav,
  SiteNavLink,
  siteNavLinkVariants,
  boldWidth,
  SiteHeaderActions,
}
