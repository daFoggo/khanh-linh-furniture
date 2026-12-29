import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

/* It stays at the top while the page scrolls, except in a low window or with large text, where it would cover too much. The app puts `scroll-pt-head` on <html>, so that nothing in focus hides under it. */
function SiteHeader({ className, ...props }: React.ComponentProps<"header">) {
  return (
    <header
      data-slot="site-header"
      className={cn(
        "sticky top-0 z-40 flex min-h-head flex-wrap items-center gap-x-1 border-b border-transparent bg-background px-pad low:static",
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
  "px-3 text-base/snug font-medium md:px-4 chosen:bg-muted",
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

/* `aria-current` marks the page that is open. */
function SiteNavLink({
  className,
  emphasis,
  render,
  ...props
}: useRender.ComponentProps<"a"> & VariantProps<typeof siteNavLinkVariants>) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          siteNavLinkVariants({ emphasis }),
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "site-nav-link" },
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
  SiteHeaderActions,
}
