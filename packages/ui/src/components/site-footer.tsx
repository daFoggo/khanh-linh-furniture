import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cn } from "@workspace/ui/lib/utils"

function SiteFooter({ className, ...props }: React.ComponentProps<"footer">) {
  return (
    <footer
      data-slot="site-footer"
      className={cn(
        "mx-pad mb-top flex flex-wrap gap-x-gap gap-y-8 rounded-panel border border-transparent surface-inverse p-inset corner",
        className
      )}
      {...props}
    />
  )
}

/* A column of links under a quiet `label`. Each child is one row, all with the same spacing. Text that is not a link is quiet too. */
function SiteFooterGroup({
  className,
  label,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "role"> & { label: string }) {
  const id = React.useId()
  return (
    <div
      role="group"
      aria-labelledby={id}
      data-slot="site-footer-group"
      className={cn(
        "flex min-w-0 flex-1 basis-32 flex-col items-start text-sm wrap-break-word text-inverse-muted *:max-w-full *:not-first:py-2.5 *:not-first:text-base [&_a]:inline-flex [&_a]:min-w-11 [&_a]:items-center [&_a]:text-inverse-foreground [&_a]:underline-offset-4 [&_a]:hover:underline",
        className
      )}
      {...props}
    >
      <p id={id} className="mb-1">
        {label}
      </p>
      {children}
    </div>
  )
}

/* The number to call, larger than the links under it. */
function SiteFooterNumber({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          "min-h-11 py-0! text-3xl! leading-tight font-semibold tracking-tight tabular-nums",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "site-footer-number" },
  })
}

/* The last line, over all columns: the name of the shop, large, and what is small print. */
function SiteFooterEnd({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="site-footer-end"
      className={cn(
        "flex basis-full flex-wrap items-end justify-between gap-4 text-sm text-inverse-muted *:min-w-0 *:data-[slot=site-brand]:mr-0 *:data-[slot=site-brand]:-mb-[0.12em] *:data-[slot=site-brand]:max-w-full *:data-[slot=site-brand]:flex-none *:data-[slot=site-brand]:text-[length:min(--spacing(18),16vw)] *:data-[slot=site-brand]:leading-tight *:data-[slot=site-brand]:text-inverse-foreground md:*:data-[slot=site-brand]:text-[length:--spacing(24)] xl:*:data-[slot=site-brand]:text-[length:--spacing(32)]",
        className
      )}
      {...props}
    />
  )
}

export { SiteFooter, SiteFooterGroup, SiteFooterNumber, SiteFooterEnd }
