import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"
import { IconX } from "@tabler/icons-react"

const toggleVariants = cva(
  "group/toggle relative inline-flex control-sm max-w-full items-center justify-center rounded-control text-sm leading-snug font-semibold outline-offset-2 select-none transition-control focus-visible:outline-2 focus-visible:outline-ring data-disabled:cursor-not-allowed data-disabled:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "gap-1.5 px-4 hover:bg-foreground/5 not-data-disabled:active:rounded-lg aria-pressed:bg-accent forced-colors:aria-pressed:bg-[SelectedItem]! forced-colors:aria-pressed:text-[SelectedItemText]! forced-colors:aria-pressed:forced-color-adjust-none data-disabled:bg-transparent [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='size-'])]:stroke-3",
        chip: "gap-1.5 bg-muted px-4 py-0.5 text-center text-balance hover:bg-accent not-data-disabled:active:rounded-lg aria-pressed:bg-inverse aria-pressed:text-inverse-foreground aria-pressed:hover:bg-inverse-hover forced-colors:border forced-colors:aria-pressed:bg-[SelectedItem]! forced-colors:aria-pressed:text-[SelectedItemText]! forced-colors:aria-pressed:forced-color-adjust-none data-disabled:bg-muted [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='size-'])]:stroke-3",
        swatch: "w-(--control-height) shrink-0 rounded-full",
        /* The shape behind the heart grows and fades on the press only: a heart that is full from the start has nothing to move from. */
        like: "isolate w-(--control-height) shrink-0 bg-background tone-blush after:absolute after:inset-0 after:-z-1 after:scale-0 after:bg-tone-3 after:shape-cookie9 hover:text-like aria-pressed:text-like aria-pressed:after:scale-125 aria-pressed:after:rotate-45 aria-pressed:after:opacity-0 aria-pressed:after:transition-[scale,rotate,opacity] aria-pressed:after:duration-300 aria-pressed:after:ease-out forced-colors:border [&_svg]:size-5 [&_svg]:transition-[scale] [&_svg]:duration-300 [&_svg]:ease-bouncy not-data-disabled:active:[&_svg]:scale-75 aria-pressed:[&_svg]:scale-110 aria-pressed:[&_svg]:fill-current",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Toggle({
  className,
  variant,
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, className }))}
      {...props}
    />
  )
}

/* The color itself is data of a product, so it comes as a value. Chosen, it has a ring and a cross to take it off: color is never the only sign. */
function ToggleSwatch({ color }: { color: string }) {
  return (
    <span
      data-slot="toggle-swatch"
      style={{ backgroundColor: color }}
      className="grid size-6 place-items-center rounded-full inset-ring ring-foreground inset-ring-foreground/20 ring-offset-2 ring-offset-background transition-[scale] duration-300 ease-bouncy group-hover/toggle:scale-110 group-aria-pressed/toggle:scale-90 group-aria-pressed/toggle:ring-2 group-data-disabled/toggle:scale-100 group-data-disabled/toggle:opacity-40 forced-colors:border forced-colors:forced-color-adjust-none"
    >
      <span className="hidden size-3.5 place-items-center rounded-full bg-background text-foreground group-aria-pressed/toggle:grid">
        <IconX aria-hidden="true" className="size-3 stroke-3" />
      </span>
    </span>
  )
}

export { Toggle, ToggleSwatch, toggleVariants }
