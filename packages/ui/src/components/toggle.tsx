import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

const toggleVariants = cva(
  "group/toggle relative inline-flex control-sm max-w-full items-center justify-center rounded-control border border-transparent text-sm leading-snug font-semibold outline-offset-2 select-none transition-control focus-visible:outline-2 focus-visible:outline-ring forced-colors:focus-visible:outline-[Highlight] data-disabled:cursor-not-allowed data-disabled:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "gap-1.5 px-3.75 hover:bg-field not-data-disabled:active:rounded-lg aria-pressed:rounded-lg aria-pressed:bg-field-hover forced-colors:aria-pressed:bg-[SelectedItem]! forced-colors:aria-pressed:text-[SelectedItemText]! forced-colors:aria-pressed:forced-color-adjust-none data-disabled:bg-transparent [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='size-'])]:stroke-3",
        chip: "gap-1.5 bg-field px-3.75 py-0.5 text-center text-balance hover:bg-field-hover not-data-disabled:active:rounded-lg aria-pressed:tick aria-pressed:bg-inverse aria-pressed:pl-2.75 aria-pressed:text-inverse-foreground aria-pressed:hover:bg-inverse-hover forced-colors:aria-pressed:bg-[SelectedItem]! forced-colors:aria-pressed:text-[SelectedItemText]! forced-colors:aria-pressed:forced-color-adjust-none data-disabled:bg-field/50 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='size-'])]:stroke-3",
        /* The shape behind the heart grows and fades on the press only: a heart that is full from the start has nothing to move from. */
        like: "isolate w-(--control-height) shrink-0 bg-background tone-blush after:absolute after:inset-0 after:-z-1 after:scale-0 after:bg-tone-3 after:shape-cookie9 hover:text-like aria-pressed:text-like aria-pressed:after:scale-125 aria-pressed:after:rotate-45 aria-pressed:after:opacity-0 aria-pressed:after:transition-[scale,rotate,opacity] aria-pressed:after:duration-300 aria-pressed:after:ease-out [&_svg]:size-5 [&_svg]:transition-[scale] [&_svg]:duration-300 [&_svg]:ease-bouncy not-data-disabled:active:[&_svg]:scale-75 aria-pressed:[&_svg]:scale-110 aria-pressed:[&_svg]:fill-current",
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
  pressed,
  defaultPressed = false,
  onPressedChange,
  disabled,
  onClick,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof toggleVariants> & {
    pressed?: boolean
    defaultPressed?: boolean
    onPressedChange?: (pressed: boolean) => void
  }) {
  const [local, setLocal] = React.useState(defaultPressed)
  const isPressed = pressed ?? local
  return (
    <button
      type="button"
      data-slot="toggle"
      aria-pressed={isPressed}
      data-pressed={isPressed ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      disabled={disabled}
      className={cn(toggleVariants({ variant, className }))}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || disabled) return
        const next = !isPressed
        if (pressed === undefined) setLocal(next)
        onPressedChange?.(next)
      }}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
