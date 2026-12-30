import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { IconCheck } from "@tabler/icons-react"
import { FieldSet } from "@workspace/ui/components/field"
import { cn } from "@workspace/ui/lib/utils"

const ChoiceContext = React.createContext<{
  name: string
  value: string
  onValueChange: (value: string) => void
} | null>(null)

/* One of a few values, as real radio buttons. Start it with a `FieldLegend`. A reason why a choice is locked belongs to the group too, through `aria-describedby`: the arrow keys skip what is locked. Inside a `<form>` the `name` sends the value without JavaScript. */
function ChoiceGroup({
  className,
  name,
  value,
  onValueChange,
  ...props
}: Omit<React.ComponentProps<"fieldset">, "name"> & {
  name?: string
  value: string
  onValueChange: (value: string) => void
}) {
  const ownName = React.useId()
  return (
    <ChoiceContext value={{ name: name ?? ownName, value, onValueChange }}>
      <FieldSet
        data-slot="choice-group"
        className={cn("min-w-0 flex-row flex-wrap gap-2", className)}
        {...props}
      />
    </ChoiceContext>
  )
}

const choiceVariants = cva(
  "relative cursor-pointer outline-offset-2 select-none has-focus-visible:outline-2 has-focus-visible:outline-ring has-disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        chip: "inline-flex control max-w-full flex-wrap items-center gap-x-2 rounded-control border border-transparent bg-secondary px-4.75 py-1.75 text-base/snug font-medium wrap-anywhere text-secondary-foreground transition-control hover:bg-field-hover active:rounded-lg has-checked:bg-inverse has-checked:text-inverse-foreground has-checked:not-has-data-[slot=swatch]:tick has-checked:hover:bg-inverse-hover has-disabled:rounded-control has-disabled:bg-field/50 has-disabled:text-muted-foreground has-data-[slot=swatch]:pl-2.75 forced-colors:has-checked:bg-[SelectedItem] forced-colors:has-checked:text-[SelectedItemText] forced-colors:has-checked:forced-color-adjust-none forced-colors:has-disabled:border-[GrayText] forced-colors:has-disabled:text-[GrayText]",
        photo:
          "[container-type:size] grid size-16 shrink-0 place-items-center rounded-xl border border-transparent bg-secondary [--cutout-height:72cqh] [--cutout-width:0.84cqw] transition-control hover:bg-field-hover active:rounded-lg has-checked:rounded-3xl has-disabled:opacity-40",
      },
    },
    defaultVariants: { variant: "chip" },
  }
)

/* The mark of ink on the corner of a small photo that is chosen: a radio in a label, or a button with `aria-pressed`. */
function ChosenMark({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="chosen-mark"
      aria-hidden="true"
      className={cn(
        "absolute -top-1 -right-1 grid size-6 scale-0 place-items-center bg-inverse text-inverse-foreground transition-[scale] duration-300 ease-springy shape-cookie9 in-chosen:scale-100 in-[label:has(:checked)]:scale-100 forced-colors:bg-[SelectedItem] forced-colors:text-[SelectedItemText] forced-colors:forced-color-adjust-none",
        className
      )}
      {...props}
    >
      <IconCheck className="size-3.5 stroke-3" />
    </span>
  )
}

/* A `Swatch` in a chip shows what is chosen by its ring; without one a tick does. `photo` holds a small `Cutout`, or a `Swatch` for a color without a photo, and its name in `VisuallyHidden`: say the chosen name beside the row. */
function Choice({
  className,
  variant = "chip",
  value,
  disabled,
  children,
  ...props
}: React.ComponentProps<"label"> &
  VariantProps<typeof choiceVariants> & {
    value: string
    disabled?: boolean
  }) {
  const group = React.use(ChoiceContext)
  if (!group) throw new Error("Choice must be used within a ChoiceGroup.")
  return (
    <label
      data-slot="choice"
      data-variant={variant}
      className={cn(choiceVariants({ variant }), className)}
      {...props}
    >
      <input
        type="radio"
        className="sr-only"
        name={group.name}
        value={value}
        checked={group.value === value}
        disabled={disabled}
        onChange={() => group.onValueChange(value)}
      />
      {children}
      {variant === "photo" && <ChosenMark />}
    </label>
  )
}

/* Why this one is locked, in words that can be seen. */
function ChoiceNote({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="choice-note"
      className={cn("text-sm font-normal", className)}
      {...props}
    />
  )
}

export { ChoiceGroup, Choice, ChoiceNote, ChosenMark }
