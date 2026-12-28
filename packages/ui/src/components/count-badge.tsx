import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

/* The size is in steps of spacing, not in rem: with large text it must not cover the icon. */
const countBadgeVariants = cva(
  "pointer-events-none absolute -top-0.5 -right-1 grid h-6 min-w-6 place-items-center px-1 text-[length:--spacing(3)] leading-none font-bold tabular-nums shape-cookie9 forced-colors:forced-color-adjust-none",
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
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof countBadgeVariants>) {
  return (
    <span
      aria-hidden="true"
      data-slot="count-badge"
      className={cn(countBadgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { CountBadge }
