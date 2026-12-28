import { cn } from "@workspace/ui/lib/utils"

/* The colors a product comes in, at most four of them as `Swatch`. They cannot be pressed: a screen reader hears one picture with `label`, the names of all colors. */
function ColourDots({
  className,
  label,
  ...props
}: Omit<React.ComponentProps<"span">, "role" | "aria-label"> & {
  label: string
}) {
  return (
    <span
      data-slot="colour-dots"
      role="img"
      aria-label={label}
      className={cn(
        "flex w-fit items-center gap-1 rounded-full bg-background/90 p-1 *:data-[slot=swatch]:size-3",
        className
      )}
      {...props}
    />
  )
}

function ColourDotsMore({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="colour-dots-more"
      className={cn("pr-1 text-xs leading-none font-semibold", className)}
      {...props}
    />
  )
}

export { ColourDots, ColourDotsMore }
