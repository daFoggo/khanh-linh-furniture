import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

const priceVariants = cva(
  "group/price flex flex-wrap items-baseline gap-x-2 font-bold wrap-anywhere tabular-nums",
  {
    variants: {
      size: {
        sm: "text-base leading-snug",
        default: "text-base leading-snug md:text-lg",
        /* why: at 200% nine digits would break in the middle of the number on a phone */
        lg: "text-[min(var(--text-3xl),12vw)] leading-snug",
      },
    },
    defaultVariants: { size: "default" },
  }
)

function Price({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"p"> & VariantProps<typeof priceVariants>) {
  return (
    <p
      data-slot="price"
      data-size={size}
      className={cn(priceVariants({ size }), className)}
      {...props}
    />
  )
}

function PriceFrom({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="price-from"
      className={cn(
        "text-sm font-medium text-muted-foreground group-data-[size=lg]/price:text-base",
        className
      )}
      {...props}
    />
  )
}

const priceNowVariants = cva("min-w-0", {
  variants: {
    tone: {
      default: "",
      sale: "text-primary",
      muted: "text-muted-foreground",
    },
  },
  defaultVariants: { tone: "default" },
})

function PriceNow({
  className,
  tone,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof priceNowVariants>) {
  return (
    <span
      data-slot="price-now"
      className={cn(priceNowVariants({ tone }), className)}
      {...props}
    />
  )
}

/* Only a screen reader hears `label`: a line through a number says nothing there. */
function PriceWas({
  className,
  label,
  children,
  ...props
}: React.ComponentProps<"s"> & { label: string }) {
  return (
    <s
      data-slot="price-was"
      className={cn(
        "min-w-0 text-sm font-medium text-muted-foreground group-data-[size=lg]/price:text-base",
        className
      )}
      {...props}
    >
      <span className="sr-only">{label} </span>
      {children}
    </s>
  )
}

export { Price, PriceFrom, PriceNow, PriceWas }
