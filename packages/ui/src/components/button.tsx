import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

/* why: a spinner takes the place of the icon beside it. Without an icon it takes its room from both paddings, so the button keeps its width and its lines. A link has no padding to give: it takes no spinner */
const buttonVariants = cva(
  "group/button relative inline-flex max-w-full items-center justify-center rounded-control border-2 border-transparent text-center font-semibold text-balance outline-offset-2 select-none transition-control focus-visible:outline-2 focus-visible:outline-ring not-data-disabled:active:rounded-lg forced-colors:aria-[current=page]:bg-[SelectedItem]! forced-colors:aria-[current=page]:text-[SelectedItemText]! forced-colors:aria-[current=page]:forced-color-adjust-none forced-colors:aria-[current=true]:bg-[SelectedItem]! forced-colors:aria-[current=true]:text-[SelectedItemText]! forced-colors:aria-[current=true]:forced-color-adjust-none data-disabled:border-transparent data-disabled:bg-accent data-disabled:text-muted-foreground data-disabled:not-has-data-[slot=spinner]:cursor-not-allowed data-disabled:has-data-[slot=spinner]:cursor-progress [&_svg]:pointer-events-none [&_svg]:shrink-0 [&>[data-slot=spinner]+svg]:hidden",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active",
        inverse:
          "bg-inverse text-inverse-foreground hover:bg-inverse-hover active:bg-inverse-hover",
        outline:
          "border-foreground hover:bg-foreground/5 active:bg-accent aria-expanded:bg-muted aria-[current=page]:bg-inverse aria-[current=page]:text-inverse-foreground aria-[current=true]:bg-inverse aria-[current=true]:text-inverse-foreground",
        ghost:
          "hover:bg-foreground/5 active:bg-accent aria-expanded:bg-muted aria-[current=page]:bg-accent aria-[current=true]:bg-accent data-disabled:bg-transparent",
        destructive:
          "bg-destructive/8 text-destructive hover:bg-destructive/13 active:bg-destructive/13",
        link: "underline underline-offset-2 hover:underline-offset-4 forced-colors:border-0 data-disabled:bg-transparent",
      },
      size: {
        default:
          "control gap-2 px-5.5 py-0.5 text-base/snug has-[>[data-slot=spinner]]:px-2.5 has-[>[data-slot=spinner]+svg]:px-5.5 [&_svg:not([class*='size-'])]:size-6 [&>[data-slot=spinner]]:size-4 [&>[data-slot=spinner]:has(+svg)]:-ml-0.5 [&>[data-slot=spinner]:has(+svg)]:size-6 [&>[data-slot=spinner]:has(+svg)]:p-0.5 [&>svg:first-child]:-ml-0.5",
        sm: "control-sm gap-1.5 px-3.5 py-0.5 text-sm/snug has-[>[data-slot=spinner]]:px-1.25 has-[>[data-slot=spinner]+svg]:px-3.5 [&_svg]:stroke-3 [&_svg:not([class*='size-'])]:size-4 [&>[data-slot=spinner]]:size-3 [&>[data-slot=spinner]:has(+svg)]:size-4",
        lg: "control-lg gap-2 px-7.5 py-0.5 text-base/snug not-data-disabled:active:rounded-xl has-[>[data-slot=spinner]]:px-4.5 has-[>[data-slot=spinner]+svg]:px-7.5 [&_svg:not([class*='size-'])]:size-6 [&>[data-slot=spinner]]:size-4 [&>[data-slot=spinner]:has(+svg)]:-ml-0.5 [&>[data-slot=spinner]:has(+svg)]:size-6 [&>[data-slot=spinner]:has(+svg)]:p-0.5 [&>svg:first-child]:-ml-0.5",
        icon: "control w-(--control-height) shrink-0 text-base [&_svg:not([class*='size-'])]:size-6 [&>[data-slot=spinner]]:size-6 [&>[data-slot=spinner]]:p-0.5",
        "icon-sm":
          "control-sm w-(--control-height) shrink-0 text-sm [&_svg:not([class*='size-'])]:size-5 [&>[data-slot=spinner]]:size-5 [&>[data-slot=spinner]]:p-0.5",
      },
    },
    compoundVariants: [
      { variant: "link", size: ["default", "sm", "lg"], className: "px-0" },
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
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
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
