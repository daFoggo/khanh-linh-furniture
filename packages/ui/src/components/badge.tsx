import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

const badgeVariants = cva(
  "group/badge inline-flex min-h-5 w-fit shrink-0 items-center justify-center gap-1 rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground [a]:hover:bg-primary-hover",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-field-hover",
        destructive:
          "bg-destructive/8 text-destructive [a]:hover:bg-destructive/13",
        inverse: "bg-inverse text-inverse-foreground",
        /* Blue is for buying and for a lower price. The size is in em, so that it grows with the text. */
        sale: "size-[4em] -rotate-8 bg-primary p-0 text-xs font-bold text-primary-foreground tabular-nums shape-cookie12 lg:text-sm",
        /* The lowest price of a sale, in large: render it as a `div` with a small word in its own `div` and the number under it. */
        burst:
          "size-[4em] -rotate-8 flex-col gap-0 bg-primary p-0 text-3xl leading-none font-bold tracking-tight text-primary-foreground tabular-nums shape-cookie12 md:text-4xl [&_div]:text-sm [&_div]:leading-tight [&_div]:font-semibold [&_div]:tracking-normal",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
