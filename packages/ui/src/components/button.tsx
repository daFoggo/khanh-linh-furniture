import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

/* why: a spinner takes the place of the icon beside it. Without an icon it takes its room from both paddings, so the button keeps its width and its lines. A link has no padding to give: it takes no spinner */
const buttonVariants = cva(
  "group/button relative inline-flex max-w-full items-center justify-center rounded-control border border-transparent text-center font-semibold text-balance outline-offset-2 select-none transition-control focus-visible:outline-2 focus-visible:outline-ring not-data-disabled:active:rounded-lg forced-colors:focus-visible:outline-[Highlight] locked:cursor-not-allowed locked:border-transparent locked:bg-field/50 locked:text-muted-foreground forced-colors:locked:border-[GrayText] forced-colors:locked:text-[GrayText] busy:cursor-progress forced-colors:chosen:bg-[SelectedItem]! forced-colors:chosen:text-[SelectedItemText]! forced-colors:chosen:forced-color-adjust-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&>[data-slot=spinner]+svg]:hidden",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active busy:bg-primary",
        tint: "bg-primary/8 text-primary hover:bg-primary/13 active:bg-primary/13 busy:bg-primary/8",
        inverse:
          "bg-inverse text-inverse-foreground hover:bg-inverse-hover active:bg-inverse-hover busy:bg-inverse",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-field-hover active:bg-field-hover aria-expanded:bg-field-hover data-[selected=true]:bg-field-hover busy:bg-secondary chosen:bg-inverse chosen:text-inverse-foreground chosen:hover:bg-inverse-hover",
        /* why: for a colored block, on which a grey fill looks dirty */
        white:
          "bg-background text-foreground hover:bg-background/70 active:bg-background/70 busy:bg-background",
        ghost:
          "hover:bg-field active:bg-field-hover aria-expanded:rounded-lg aria-expanded:bg-field-hover locked:bg-transparent busy:bg-transparent chosen:not-has-data-[slot=swatch]:bg-inverse chosen:not-has-data-[slot=swatch]:text-inverse-foreground chosen:not-has-data-[slot=swatch]:hover:bg-inverse-hover chosen:has-data-[slot=swatch]:bg-transparent",
        destructive:
          "bg-destructive/8 text-destructive hover:bg-destructive/13 active:bg-destructive/13 busy:bg-destructive/8",
        link: "border-0 underline underline-offset-2 hover:underline-offset-4 locked:bg-transparent locked:underline-offset-2",
      },
      size: {
        default:
          "control gap-2 px-5.75 py-0.75 text-base/snug has-data-[icon=inline-end]:pr-3.75 has-data-[icon=inline-start]:pl-3.75 has-[>[data-slot=spinner]]:px-2.75 has-[>[data-slot=spinner]+svg]:px-5.75 has-[>[data-slot=spinner]+svg]:pl-3.75 [&_svg:not([class*='size-'])]:size-6 [&>[data-slot=spinner]]:size-4 [&>[data-slot=spinner]:has(+svg)]:size-6 [&>[data-slot=spinner]:has(+svg)]:p-0.5",
        sm: "control-sm gap-1.5 px-3.75 py-0.75 text-sm/snug has-data-[icon=inline-end]:pr-2.75 has-data-[icon=inline-start]:pl-2.75 has-[>[data-slot=spinner]]:px-1.5 has-[>[data-slot=spinner]+svg]:px-3.75 has-[>[data-slot=spinner]+svg]:pl-2.75 [&_svg]:stroke-3 [&_svg:not([class*='size-'])]:size-4 [&>[data-slot=spinner]]:size-3 [&>[data-slot=spinner]:has(+svg)]:size-4",
        lg: "control-lg gap-2 px-7.75 py-0.75 text-base/snug not-data-disabled:active:rounded-xl has-data-[icon=inline-end]:pr-5.75 has-data-[icon=inline-start]:pl-5.75 has-[>[data-slot=spinner]]:px-4.75 has-[>[data-slot=spinner]+svg]:px-7.75 has-[>[data-slot=spinner]+svg]:pl-5.75 [&_svg:not([class*='size-'])]:size-6 [&>[data-slot=spinner]]:size-4 [&>[data-slot=spinner]:has(+svg)]:size-6 [&>[data-slot=spinner]:has(+svg)]:p-0.5",
        icon: "control w-(--control-height) shrink-0 text-base [&_svg:not([class*='size-'])]:size-6 [&>[data-slot=spinner]]:size-6 [&>[data-slot=spinner]]:p-0.5",
        "icon-sm":
          "control-sm w-(--control-height) shrink-0 text-sm [&_svg:not([class*='size-'])]:size-5 [&>[data-slot=spinner]]:size-5 [&>[data-slot=spinner]]:p-0.5",
      },
    },
    compoundVariants: [
      {
        variant: "link",
        size: ["default", "sm", "lg"],
        className:
          "px-0 has-data-[icon=inline-end]:pr-0 has-data-[icon=inline-start]:pl-0",
      },
      {
        variant: "secondary",
        size: ["default", "sm", "lg"],
        className: "chosen:tick",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  repeat = false,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    repeat?: boolean
  }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(
        buttonVariants({ variant, size }),
        repeat && "not-data-disabled:active:rounded-control",
        className
      )}
      {...props}
    />
  )
}

function ButtonLink({
  className,
  variant = "default",
  size = "default",
  render,
  ...props
}: useRender.ComponentProps<"a"> & VariantProps<typeof buttonVariants>) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          buttonVariants({ variant, size }),
          "aria-disabled:pointer-events-none",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "button-link", variant, size },
  })
}

export { Button, ButtonLink, buttonVariants }
