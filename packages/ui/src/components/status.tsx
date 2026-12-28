import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"
import { IconLock } from "@tabler/icons-react"

/* The text names the state and the mark repeats it, so nobody needs the color. */
const statusVariants = cva(
  "inline-flex items-center gap-2 font-normal text-muted-foreground before:size-2 before:shrink-0 before:rounded-full",
  {
    variants: {
      variant: {
        on: "before:bg-success forced-colors:before:bg-[CanvasText]",
        off: "before:border before:border-input",
        locked: "gap-1 text-destructive before:hidden",
      },
    },
  }
)

function Status({
  className,
  variant,
  children,
  ...props
}: React.ComponentProps<"span"> &
  Required<VariantProps<typeof statusVariants>>) {
  return (
    <span
      data-slot="status"
      className={cn(statusVariants({ variant }), className)}
      {...props}
    >
      {variant === "locked" && (
        <IconLock className="size-4 shrink-0" aria-hidden="true" />
      )}
      {children}
    </span>
  )
}

export { Status }
