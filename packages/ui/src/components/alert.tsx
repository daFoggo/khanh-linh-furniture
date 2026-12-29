import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-xl border border-transparent px-3.5 py-3 text-left text-sm in-data-[slot$=dialog-content]:border-0 in-data-[slot$=dialog-content]:bg-transparent in-data-[slot$=dialog-content]:p-0 has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2.5 *:[svg]:row-span-3 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4 has-[>svg]:[&>:not(svg)]:col-start-2",
  {
    variants: {
      variant: {
        default: "bg-field text-foreground",
        destructive:
          "bg-destructive/8 text-destructive *:data-[slot=alert-description]:text-destructive *:[svg]:text-current",
        /* A band across the whole window, above the header. On ink every text and link in it is light. */
        notice:
          "rounded-none surface-inverse px-pad py-2 text-center [--foreground:var(--inverse-foreground)] [--muted-foreground:var(--inverse-foreground)] selection:text-inverse",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const show = (alert: HTMLElement | null) => {
  alert?.scrollIntoView({ block: "nearest" })
}

/* An alert may appear far from what the person pressed, so it comes into view. A note is part of the page and stays where it is. */
function Alert({
  className,
  variant,
  role = "alert",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role={role}
      ref={role === "alert" ? show : undefined}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

/* The same frame for something that stays and takes the focus, instead of a message that is read aloud. */
function AlertRegion({
  className,
  label,
  ...props
}: Omit<React.ComponentProps<"section">, "aria-label"> & { label: string }) {
  return (
    <section
      data-slot="alert"
      aria-label={label}
      tabIndex={-1}
      className={cn(alertVariants(), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "text-sm text-balance text-muted-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
        className
      )}
      {...props}
    />
  )
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn("absolute top-2 right-2", className)}
      {...props}
    />
  )
}

export { Alert, AlertRegion, AlertTitle, AlertDescription, AlertAction }
