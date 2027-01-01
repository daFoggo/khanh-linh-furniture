import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { Shape, type ShapeName } from "@workspace/ui/components/shape"
import { tones, type Tone } from "@workspace/ui/lib/tone"
import { cn } from "@workspace/ui/lib/utils"

const featureVariants = cva("group/feature relative isolate flex min-w-0", {
  variants: {
    surface: {
      tone: "flex-col overflow-hidden rounded-card bg-tone text-foreground transition-colors duration-200 corner has-data-[slot=feature-link]:transition-[border-radius,background-color] has-data-[slot=feature-link]:duration-300 has-data-[slot=feature-link]:ease-bouncy has-data-[slot=feature-link]:hover:bg-tone-2 has-data-[slot=feature-link]:active:rounded-tile",
      plain: "items-start gap-4 sm:flex-col",
      split:
        "flex-col gap-x-gap gap-y-6 lg:grid lg:grid-cols-[7fr_5fr] lg:rounded-card lg:bg-tone lg:corner lg:**:data-[slot=product-gallery]:rounded-card",
    },
    entrance: {
      none: "",
      settle:
        "motion-safe:animate-[hero-settle_300ms_var(--ease-out)_backwards]",
      rise: "motion-safe:animate-[hero-rise_300ms_var(--ease-out)_backwards]",
    },
  },
  defaultVariants: { surface: "tone", entrance: "none" },
})

/* One thing to say, in a block of its own: a product, a room, a promise of the shop. `tone` is a colored block, or grey without a `tone`; `plain` stands on the page; `split` has a `FeaturePanel` beside what it shows, and stands on the page on a phone. The app gives a block with a `FeatureMedia` its height. */
function Feature({
  className,
  surface = "tone",
  entrance = "none",
  tone,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof featureVariants> & { tone?: Tone }) {
  return (
    <div
      data-slot="feature"
      data-surface={surface}
      className={cn(
        featureVariants({ surface, entrance }),
        tone && tones[tone],
        className
      )}
      {...props}
    />
  )
}

/* The white part of a `split` block, for what there is to read and press. */
function FeaturePanel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="feature-panel"
      className={cn(
        "flex min-w-0 flex-col gap-6 lg:my-3 lg:mr-3 lg:rounded-card lg:bg-background lg:p-inset lg:corner",
        className
      )}
      {...props}
    />
  )
}

/* Side by side. On a phone the row scrolls, and the last block in sight is cut, so that it is seen to go on. */
function FeatureRow({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="feature-row"
      className={cn(
        "-mx-pad flex snap-x scroll-px-pad scrollbar-none gap-gap overflow-x-auto overscroll-x-contain px-pad *:min-w-[42%] *:flex-1 *:snap-start max-[90rem]:has-data-[slot=price-was]:**:data-[slot=price]:min-h-12 max-xl:has-data-[slot=price-from]:**:data-[slot=price]:min-h-12 sm:*:min-w-0 lg:mx-0 lg:overflow-visible lg:px-0",
        className
      )}
      {...props}
    />
  )
}

/* A `Cutout` stands above the caption. A `Photo` fills the whole block, and the caption stands on it. */
function FeatureMedia({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="feature-media"
      className={cn(
        "[container-type:size] grid min-h-0 w-full flex-1 items-end justify-items-center [--cutout-height:88cqh] [--cutout-width:0.84cqw] has-data-[slot=photo]:absolute has-data-[slot=photo]:inset-0 has-data-[slot=photo]:-z-1 has-data-[slot=photo]:rounded-[inherit] *:data-[slot=cutout]:transition-[translate] *:data-[slot=cutout]:duration-300 *:data-[slot=cutout]:ease-bouncy *:data-[slot=photo]:transition-[scale] *:data-[slot=photo]:duration-300 *:data-[slot=photo]:ease-out motion-safe:group-hover/feature:*:data-[slot=cutout]:-translate-y-2 motion-safe:group-hover/feature:*:data-[slot=photo]:scale-[1.03]",
        className
      )}
      {...props}
    />
  )
}

const featureFigureVariants = cva(
  "relative isolate grid size-16 shrink-0 place-items-center group-has-data-[slot=feature-link]/feature:*:data-[slot=shape]:transition-shape group-has-data-[slot=feature-link]/feature:group-hover/feature:*:data-[slot=shape]:rotate-40 group-has-data-[slot=feature-link]/feature:group-hover/feature:*:data-[slot=shape]:shape-cookie9 [&_svg]:transition-[rotate] [&_svg]:duration-300 [&_svg]:ease-springy group-has-data-[slot=feature-link]/feature:group-hover/feature:[&_svg]:-rotate-40",
  {
    variants: {
      variant: {
        default: "",
        strong: "[--tone-2:var(--tone-3)]",
        stamp:
          "-rotate-8 px-4 text-center text-sm leading-tight font-semibold whitespace-pre-line text-inverse-foreground [--tone-2:var(--inverse)] lg:text-base",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

/* `strong` is for a figure on a block of the same tone; `stamp` holds a few words and lies over a photo. */
function FeatureFigure({
  className,
  shape,
  variant,
  children,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof featureFigureVariants> & { shape: ShapeName }) {
  return (
    <span
      data-slot="feature-figure"
      className={cn(featureFigureVariants({ variant }), className)}
      {...props}
    >
      <Shape shape={shape} />
      {children}
    </span>
  )
}

function FeatureCaption({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="feature-caption"
      className={cn(
        "flex min-w-0 flex-col gap-1 group-has-data-[slot=photo]/feature:m-2 group-has-data-[slot=photo]/feature:mt-auto group-has-data-[slot=photo]/feature:w-fit group-has-data-[slot=photo]/feature:max-w-[calc(100%-1rem)] group-has-data-[slot=photo]/feature:rounded-tile group-has-data-[slot=photo]/feature:bg-background group-has-data-[slot=photo]/feature:px-3 group-has-data-[slot=photo]/feature:py-2 group-data-[surface=tone]/feature:not-group-has-data-[slot=photo]/feature:p-inset-sm",
        className
      )}
      {...props}
    />
  )
}

function FeatureTitle({
  className,
  level = 3,
  size = "default",
  children,
  ...props
}: React.ComponentProps<"h3"> & {
  level?: 2 | 3
  size?: "default" | "title"
}) {
  const Heading = level === 2 ? "h2" : "h3"
  return (
    <Heading
      data-slot="feature-title"
      className={cn(
        "text-balance wrap-anywhere",
        size === "title"
          ? "text-title"
          : "text-base leading-snug font-semibold md:text-lg",
        className
      )}
      {...props}
    >
      {children}
    </Heading>
  )
}

/* The link in a `FeatureTitle`. A press anywhere on the block follows it. */
function FeatureLink({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          "underline-offset-4 group-hover/feature:underline after:absolute after:inset-0 after:rounded-[inherit]",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "feature-link" },
  })
}

const featureNumberVariants = cva("font-bold tabular-nums", {
  variants: {
    size: {
      title: "text-title",
      heading: "text-heading",
      display: "text-display",
    },
  },
  defaultVariants: { size: "heading" },
})

function FeatureNumber({
  className,
  size,
  ...props
}: React.ComponentProps<"p"> & VariantProps<typeof featureNumberVariants>) {
  return (
    <p
      data-slot="feature-number"
      className={cn(featureNumberVariants({ size }), className)}
      {...props}
    />
  )
}

/* What a large `FeatureNumber` counts, on a line of its own. */
function FeatureUnit({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="feature-unit"
      className={cn("block text-title", className)}
      {...props}
    />
  )
}

/* A number with what it counts under it, for the inside of a shape. */
function FeatureAmount({
  className,
  size = "default",
  unit,
  children,
  ...props
}: React.ComponentProps<"span"> & {
  size?: "default" | "display"
  unit: string
}) {
  return (
    <span
      data-slot="feature-amount"
      data-size={size}
      className={cn(
        "group/amount grid justify-items-center gap-0.5 data-[size=display]:text-display data-[size=display]:font-bold",
        className
      )}
      {...props}
    >
      <span className="leading-none tabular-nums">{children}</span>
      <span className="text-xs leading-none font-semibold tracking-normal group-data-[size=display]/amount:text-base md:text-sm md:leading-none">
        {unit}
      </span>
    </span>
  )
}

function FeatureText({
  className,
  tone = "muted",
  ...props
}: React.ComponentProps<"p"> & { tone?: "muted" | "default" }) {
  return (
    <p
      data-slot="feature-text"
      data-tone={tone}
      className={cn(
        "max-w-prose text-base text-pretty wrap-anywhere text-muted-foreground data-[tone=default]:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Feature,
  FeaturePanel,
  FeatureRow,
  FeatureMedia,
  FeatureFigure,
  FeatureCaption,
  FeatureTitle,
  FeatureLink,
  FeatureNumber,
  FeatureUnit,
  FeatureAmount,
  FeatureText,
}
