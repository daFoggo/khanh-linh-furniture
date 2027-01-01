import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { Shape } from "@workspace/ui/components/shape"
import { tones, type Tone } from "@workspace/ui/lib/tone"
import { cn } from "@workspace/ui/lib/utils"

/* why: four in a row on a phone from 360 px on, so that the eight kinds fill two rows; never five */
const rowsOnPhone =
  "grid grid-cols-[repeat(auto-fill,minmax(max(4.5rem,25%),1fr))] gap-y-4"

const shapeNavVariants = cva("", {
  variants: {
    size: {
      /* why: below lg the last item in sight is cut in half, so that the row is seen to scroll. From lg on the row spreads from margin to margin; the links are 4 px wider than their shapes. Up to four stay together, or they would stand at the two ends of the page */
      default:
        "-mx-pad flex scrollbar-none gap-1 overflow-x-auto px-pad whitespace-nowrap [--in-sight:3.5] *:basis-[calc((100%+var(--pad))/var(--in-sight)-var(--spacing))] min-[30rem]:[--in-sight:4.5] sm:[--in-sight:5.5] md:[--in-sight:7.5] lg:px-[calc(var(--pad)-var(--spacing))] lg:*:max-w-40 lg:*:basis-auto lg:has-[>:nth-child(5)]:justify-between",
      lg: [
        rowsOnPhone,
        "md:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] md:gap-x-2 in-data-[slot=nav-panel-content]:xl:grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))]",
      ],
      xl: [
        rowsOnPhone,
        "md:-mx-pad md:flex md:scrollbar-none md:overflow-x-auto md:px-[calc(var(--pad)-var(--spacing))] md:*:max-w-40 md:has-[>:nth-child(5)]:justify-between",
      ],
    },
  },
  defaultVariants: { size: "default" },
})

const showInMiddle = (list: HTMLElement, link: Element | null) => {
  const item = link?.closest("li")
  if (!item) return
  const left = item.offsetLeft - list.offsetLeft
  if (
    left >= list.scrollLeft &&
    left + item.clientWidth <= list.scrollLeft + list.clientWidth
  )
    return
  list.scrollLeft = left - (list.clientWidth - item.clientWidth) / 2
}

/* The strip stays on the page while the router moves `aria-current` to another link. */
const followChosen = (list: HTMLElement | null) => {
  if (!list) return
  const show = () => showInMiddle(list, list.querySelector("[aria-current]"))
  show()
  const observer = new MutationObserver(show)
  observer.observe(list, { subtree: true, attributeFilter: ["aria-current"] })
  return () => observer.disconnect()
}

/* A browser leaves a link that is half in sight where it is. Only for the keyboard: under a finger the link must not move away. */
const showFocus = ({
  currentTarget,
  target,
}: React.FocusEvent<HTMLElement>) => {
  if (target.matches(":focus-visible")) showInMiddle(currentTarget, target)
}

/* Kinds or rooms to choose from. `default` is one row that scrolls, to go from one to the next; `lg` breaks into rows, to choose the first; `xl` does so on a phone and is one row of the largest shapes on a wide page. Pass its name as `aria-label`. Without any link nothing shows. */
function ShapeNav({
  className,
  size = "default",
  children,
  ...props
}: React.ComponentProps<"nav"> & VariantProps<typeof shapeNavVariants>) {
  return (
    <nav
      data-slot="shape-nav"
      data-size={size}
      className={cn("group/shape-nav min-w-0 not-has-[li]:hidden", className)}
      {...props}
    >
      <ul
        // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Safari does not call a list without markers a list, https://bugs.webkit.org/show_bug.cgi?id=170179
        role="list"
        data-slot="shape-nav-list"
        ref={followChosen}
        onFocus={showFocus}
        className={shapeNavVariants({ size })}
      >
        {children}
      </ul>
    </nav>
  )
}

/* `aria-current` marks the one that is open. */
function ShapeNavLink({
  className,
  tone,
  render,
  ...props
}: useRender.ComponentProps<"a"> & { tone?: Tone }) {
  const link = useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        /* why: a row that scrolls cuts off a ring around the link, so the ring is inside */
        className: cn(
          "flex h-full flex-col items-center gap-1.5 rounded-tile px-1 py-2 text-center group-data-[size=lg]/shape-nav:px-0 focus-visible:-outline-offset-2 max-md:group-data-[size=xl]/shape-nav:px-0",
          tone && tones[tone],
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "shape-nav-link", tone: tone ?? "none" },
  })
  return <li className="min-w-min shrink-0">{link}</li>
}

/* A photo of a product or a word stands on the shape; with `variant="clip"` a photo of a room is cut by it. A word on a shape without a tone turns the shape to ink when chosen. */
function ShapeNavFigure({
  className,
  shape,
  active,
  variant = "backdrop",
  children,
  ...props
}: React.ComponentProps<"span"> &
  Pick<React.ComponentProps<typeof Shape>, "shape" | "active" | "variant">) {
  return (
    <span
      data-slot="shape-nav-figure"
      className={cn(
        "[container-type:size] relative isolate grid size-16 shrink-0 place-items-center text-[length:--spacing(6)] leading-none font-bold tabular-nums transition-colors duration-200 [--cutout-height:72cqh] in-data-[tone=none]:not-has-[img]:[--tone-3:var(--inverse)] *:data-[slot=cutout]:transition-[translate] *:data-[slot=cutout]:duration-300 *:data-[slot=cutout]:ease-bouncy md:size-20 md:text-[length:--spacing(7)] group-data-[size=lg]/shape-nav:md:size-24 group-data-[size=xl]/shape-nav:md:size-18 group-data-[size=default]/shape-nav:lg:size-24 group-data-[size=xl]/shape-nav:lg:size-24 group-data-[size=default]/shape-nav:xl:size-28 group-data-[size=default]/shape-nav:xl:text-[length:--spacing(9)] group-data-[size=xl]/shape-nav:xl:size-32 group-data-[size=xl]/shape-nav:xl:text-[length:--spacing(10)] in-data-[tone=none]:not-has-[img]:engaged:text-inverse-foreground motion-safe:engaged:*:data-[slot=cutout]:-translate-y-2",
        className
      )}
      {...props}
    >
      {variant === "clip" ? (
        <Shape variant="clip" shape={shape} active={active}>
          {children}
        </Shape>
      ) : (
        <>
          <Shape shape={shape} active={active} />
          {children}
        </>
      )}
    </span>
  )
}

/* Its padding hangs outside the link, so the name has the whole width of the link and breaks in the same place when it is chosen. */
function ShapeNavLabel({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="shape-nav-label"
      className={cn(
        "-mx-2 rounded-control px-2 py-1 text-sm leading-snug font-semibold in-chosen:bg-inverse in-chosen:text-inverse-foreground md:text-base forced-colors:in-chosen:bg-[SelectedItem] forced-colors:in-chosen:text-[SelectedItemText] forced-colors:in-chosen:forced-color-adjust-none",
        className
      )}
      {...props}
    />
  )
}

export { ShapeNav, ShapeNavLink, ShapeNavFigure, ShapeNavLabel }
