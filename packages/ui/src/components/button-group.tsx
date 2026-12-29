import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

const buttonGroupVariants = cva(
  "max-w-full *:focus-visible:relative *:focus-visible:z-10",
  {
    variants: {
      variant: {
        joined:
          "flex w-fit items-stretch *:data-slot:rounded-r-none [&>[data-slot]:not(:has(~[data-slot]))]:rounded-r-control! [&>[data-slot]~[data-slot]]:rounded-l-none [&>[data-slot]~[data-slot]]:border-l-0",
        spaced: "flex flex-wrap items-center gap-2",
        /* One part for the way back, two for the main action, or one under the other when a word does not fit. */
        footer:
          "flex flex-wrap gap-3 *:grow *:basis-1/4 *:px-3 *:last:grow-2 *:last:basis-1/2",
        dialog:
          "flex shrink-0 flex-wrap gap-3 max-sm:*:grow max-sm:*:basis-1/4 max-sm:*:px-3 max-sm:*:last:grow-2 max-sm:*:last:basis-1/2 sm:justify-end",
      },
    },
    defaultVariants: {
      variant: "joined",
    },
  }
)

function ButtonGroup({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof buttonGroupVariants>) {
  return (
    <div
      role="group"
      data-slot="button-group"
      className={cn(buttonGroupVariants({ variant }), className)}
      {...props}
    />
  )
}

export { ButtonGroup }
