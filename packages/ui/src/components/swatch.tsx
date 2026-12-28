import { cn } from "@workspace/ui/lib/utils"
import { IconX } from "@tabler/icons-react"

/* The color itself is data of a product, so it comes as a value. The link, button or label around it says what is chosen or locked. Color is never the only sign: a chosen dot has a ring, and a cross when a press takes it off again; a locked one has a line through it. */
function Swatch({
  className,
  color,
  ...props
}: Omit<React.ComponentProps<"span">, "color" | "children" | "style"> & {
  color: string
}) {
  return (
    <span
      data-slot="swatch"
      aria-hidden="true"
      style={{ backgroundColor: color }}
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full inset-ring ring-foreground inset-ring-foreground/20 ring-offset-background transition-[scale] duration-300 ease-bouncy group-hover/button:not-in-data-disabled:scale-110 in-data-disabled:slashed in-data-disabled:opacity-40 in-chosen:scale-90 in-chosen:ring-2 in-chosen:ring-offset-2 in-[label:has(:checked)]:scale-90 in-[label:has(:checked)]:ring-2 in-[label:has(:checked)]:ring-offset-2 in-[label:has(:disabled)]:slashed in-[label:has(:disabled)]:opacity-40 forced-colors:border forced-colors:border-[CanvasText] forced-colors:opacity-100 forced-colors:forced-color-adjust-none",
        className
      )}
      {...props}
    >
      <span className="hidden size-3.5 place-items-center rounded-full bg-background text-foreground in-chosen:grid">
        <IconX className="size-3 stroke-3" />
      </span>
    </span>
  )
}

export { Swatch }
