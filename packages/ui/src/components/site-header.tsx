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
          "group/site-brand mr-auto inline-flex control-sm max-w-max min-w-min flex-1 basis-24 items-center text-xl leading-tight font-bold tracking-tight xs:text-2xl xl:mr-8",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "site-brand" },
  })
}

function watchFooterDot(node: HTMLSpanElement | null) {
  if (!node || !node.closest("[data-slot=site-footer]")) return undefined
  if (
    typeof IntersectionObserver === "undefined" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return undefined
  const rect = node.getBoundingClientRect()
  if (rect.top < window.innerHeight && rect.bottom > 0) return undefined
  node.dataset.reveal = "wait"
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      node.dataset.reveal = "in"
      observer.disconnect()
    },
    { threshold: 0.1 }
  )
  observer.observe(node)
  return () => observer.disconnect()
}

/* The name of the shop as its logo: a clover takes the place of the dot of the last "i". The text stays the plain name, to be read, found and copied. */
function SiteBrandName({ children }: { children: string }) {
  const at = children.lastIndexOf("i")
  if (at < 0) return children
  return (
    <span className="whitespace-pre-wrap">
      {children.slice(0, at)}
      <span className="relative">
        i
        <span
          ref={watchFooterDot}
          aria-hidden="true"
          data-slot="site-brand-dot"
          className="absolute top-[calc(50%-0.335em)] left-[calc(50%+0.02em)] h-[0.28em] w-[0.26em] -translate-1/2 bg-background after:absolute after:top-[calc(50%+0.013em)] after:left-1/2 after:size-[0.25em] after:-translate-1/2 after:bg-mark after:transition-[clip-path,rotate,scale] after:duration-300 after:ease-springy after:shape-cookie4 group-hover/site-brand:after:scale-[1.2] group-hover/site-brand:after:rotate-90 group-hover/site-brand:after:shape-flower group-focus-visible/site-brand:after:scale-[1.2] group-focus-visible/site-brand:after:rotate-90 group-focus-visible/site-brand:after:shape-flower in-data-[slot=site-footer]:bg-inverse forced-colors:hidden"
        />
      </span>
      {children.slice(at + 1)}
    </span>
  )
}

/* The way to the search: an icon, and from xl on a field to press. */
function SiteSearchLink({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "*:not-[svg]:max-xl:sr-only xl:mr-1 xl:w-72 xl:justify-start xl:gap-2.5 xl:rounded-xl xl:bg-field xl:px-3.75 xl:text-base xl:font-normal xl:text-muted-foreground xl:hover:bg-field-hover xl:chosen:not-has-data-[slot=swatch]:bg-background xl:chosen:not-has-data-[slot=swatch]:font-semibold xl:chosen:not-has-data-[slot=swatch]:text-foreground xl:chosen:not-has-data-[slot=swatch]:outline-2 xl:chosen:not-has-data-[slot=swatch]:-outline-offset-2 xl:chosen:not-has-data-[slot=swatch]:outline-ring xl:chosen:not-has-data-[slot=swatch]:hover:bg-background xl:[&_svg]:text-foreground",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "site-search-link" },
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
  SiteBrandName,
  SiteSearchLink,
  SiteNav,
  SiteNavLink,
  siteNavLinkVariants,
  boldWidth,
  SiteHeaderActions,
}
