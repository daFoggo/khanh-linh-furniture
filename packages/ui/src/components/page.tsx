import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

function Page({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"main"> & { size?: "default" | "sm" | "md" | "full" }) {
  return (
    <main
      id="content"
      tabIndex={-1}
      data-slot="page"
      data-size={size}
      className={cn(
        "group/page mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 outline-none data-[size=full]:max-w-none data-[size=full]:px-pad data-[size=full]:pb-sec data-[size=md]:my-auto data-[size=md]:max-w-md data-[size=sm]:my-[18svh] data-[size=sm]:max-w-sm md:p-8",
        className
      )}
      {...props}
    />
  )
}

function PageHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-header"
      className={cn(
        "flex min-h-8 flex-wrap items-center justify-between gap-4",
        className
      )}
      {...props}
    />
  )
}

function PageIntro({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-intro"
      className={cn(
        "flex min-w-0 flex-col gap-1 group-data-[size=md]/page:gap-2",
        className
      )}
      {...props}
    />
  )
}

/* `title` is for a name beside other things, such as that of a product: it may be long, and the page is about its photo. `display` is for the one sentence that opens the shop. */
function PageTitle({
  className,
  size = "default",
  children,
  ...props
}: React.ComponentProps<"h1"> & { size?: "default" | "title" | "display" }) {
  return (
    <h1
      data-slot="page-title"
      tabIndex={-1}
      className={cn(
        "min-w-0 font-heading text-2xl leading-tight font-semibold tracking-tight text-balance wrap-anywhere outline-none group-data-[size=full]/page:text-heading sm:group-data-[size=md]/page:text-3xl",
        size === "title" && "text-title group-data-[size=full]/page:text-title",
        size === "display" &&
          "text-display group-data-[size=full]/page:text-display",
        className
      )}
      {...props}
    >
      {children}
    </h1>
  )
}

function PageDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="page-description"
      className={cn(
        "max-w-prose text-sm text-pretty wrap-anywhere text-muted-foreground group-data-[size=full]/page:text-base group-data-[size=md]/page:text-base",
        className
      )}
      {...props}
    />
  )
}

function PageCode({ children }: { children: string }) {
  return <code className="block text-xs">{children}</code>
}

function PageActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-actions"
      className={cn("flex flex-wrap items-center gap-2", className)}
      {...props}
    />
  )
}

function PageProgress({ label }: { label: string }) {
  return (
    <output
      data-slot="page-progress"
      className="fixed inset-x-0 top-0 z-50 block h-0.5 animate-in overflow-hidden delay-300 fill-mode-both fade-in"
    >
      <span className="block h-full w-1/3 animate-page-progress bg-primary motion-reduce:w-full motion-reduce:animate-none" />
      <span className="sr-only">{label}</span>
    </output>
  )
}

/* The browser's own jump adds a history entry the router cannot place, and Back then leaves the page */
function jumpWithoutHistory(event: React.MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById(
    decodeURIComponent(event.currentTarget.hash.slice(1))
  )
  if (!(target instanceof HTMLElement)) return
  event.preventDefault()
  target.scrollIntoView()
  target.focus({ preventScroll: true })
}

/* `href` names an element with that id and `tabIndex={-1}`, so that it can take the focus. */
function SkipLink({
  className,
  children,
  href = "#content",
  onClick,
  ...props
}: React.ComponentProps<"a">) {
  return (
    <a
      data-slot="skip-link"
      href={href}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) jumpWithoutHistory(event)
      }}
      className={cn(
        "sr-only rounded-xl bg-popover text-sm font-medium text-popover-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2",
        className
      )}
      {...props}
    >
      {children}
    </a>
  )
}

export {
  Page,
  PageActions,
  PageCode,
  PageDescription,
  PageHeader,
  PageIntro,
  PageProgress,
  PageTitle,
  SkipLink,
}
