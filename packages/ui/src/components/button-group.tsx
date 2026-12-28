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
        /* One part for the way back, two for the main action. */
        footer: "grid grid-cols-[1fr_2fr] gap-3 *:px-3 *:only:col-span-full",
        dialog:
          "grid shrink-0 grid-cols-[1fr_2fr] gap-3 *:only:col-span-full max-sm:*:px-3 sm:flex sm:justify-end",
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
