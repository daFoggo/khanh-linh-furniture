import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

/* The size is in steps of spacing, not in rem: with large text it must not cover the icon. */
const countBadgeVariants = cva(
  "pointer-events-none absolute -top-0.5 -right-1 grid h-6 min-w-6 place-items-center px-1 text-[length:--spacing(3)] leading-none font-bold tabular-nums transition-[scale,opacity] duration-300 ease-bouncy shape-cookie9 starting:scale-50 starting:opacity-0 forced-colors:forced-color-adjust-none",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        like: "bg-like text-primary-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

/* The button around it says the number in its name, so this part stays silent. */
function CountBadge({
  className,
  variant,
  children,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof countBadgeVariants>) {
  /* why: suppress the bump on SSR mount and the first localStorage hydration read */
  const ref = React.useRef<HTMLSpanElement>(null)
  const mounted = React.useRef(false)
  const previous = React.useRef<number | undefined>(undefined)
  const count =
    typeof children === "number"
      ? children
      : typeof children === "string"
        ? Number(children)
        : Number.NaN

  React.useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      previous.current = Number.isFinite(count) ? count : undefined
      return
    }
    if (
      Number.isFinite(count) &&
      previous.current !== undefined &&
      count > previous.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      ref.current?.animate(
        [{ scale: "1" }, { scale: "1.25", offset: 0.45 }, { scale: "1" }],
        {
          duration: 300,
          easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
        }
      )
    }
    previous.current = Number.isFinite(count) ? count : undefined
  }, [count])

  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="count-badge"
      className={cn(countBadgeVariants({ variant }), className)}
      {...props}
    >
      {children}
    </span>
  )
}

export { CountBadge }
