import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { tones, type Tone } from "@workspace/ui/lib/tone"
import { cn } from "@workspace/ui/lib/utils"

const productTileVariants = cva(
  "group/product-tile relative flex min-w-0 flex-col in-data-[surface=tone]:rounded-card in-data-[surface=tone]:bg-background in-data-[surface=tone]:p-2 in-data-[surface=tone]:pb-4 in-data-[surface=tone]:corner in-data-[surface=tone]:*:not-first:mx-2 *:data-[slot=price]:mt-auto *:data-[slot=price]:pt-1.5 md:in-data-[surface=tone]:*:not-first:mx-3",
  {
    variants: {
      span: { normal: "", wide: "md:col-span-2" },
      look: {
        default: "",
        faded:
          "**:data-[slot=cutout]:opacity-70 **:data-[slot=photo]:opacity-70",
      },
    },
    defaultVariants: { span: "normal", look: "default" },
  }
)

/* One product in a list such as `ProductGrid`. In a `Section` with a tone it is a white card. `wide` takes two of the four columns from `md` on: the app says so only where the row has two left. */
function ProductTile({
  className,
  span = "normal",
  look,
  ...props
}: React.ComponentProps<"li"> & VariantProps<typeof productTileVariants>) {
  return (
    <li
      data-slot="product-tile"
      data-span={span}
      className={cn(productTileVariants({ span, look }), className)}
      {...props}
    />
  )
}

const productTileMediaVariants = cva(
  /* why: the height of a wide tile is one column of the grid, which only the grid knows */
  "[container-type:size] relative grid aspect-square shrink-0 justify-items-center overflow-hidden rounded-tile bg-tone text-foreground transition-colors duration-200 forced-color-adjust-none [--cutout-height:62cqh] [--cutout-width:1cqh] corner group-hover/product-tile:bg-tone-2 in-data-[surface=tone]:bg-background in-data-[surface=tone]:group-hover/product-tile:bg-background *:data-[slot=badge]:absolute *:data-[slot=badge]:top-2 *:data-[slot=badge]:left-2 *:data-[slot=colour-dots]:absolute *:data-[slot=colour-dots]:bottom-2 *:data-[slot=colour-dots]:left-2 *:data-[slot=cutout]:transition-[translate] *:data-[slot=cutout]:duration-300 *:data-[slot=cutout]:ease-bouncy *:data-[slot=photo]:absolute *:data-[slot=photo]:inset-0 motion-safe:group-hover/product-tile:*:data-[slot=cutout]:-translate-y-1.5 max-md:in-data-[surface=tone]:aspect-square! min-[20rem]:max-md:group-odd/product-tile:group-last/product-tile:aspect-video min-[20rem]:max-md:group-odd/product-tile:group-last/product-tile:[--cutout-width:1.5cqh] md:group-data-[span=wide]/product-tile:aspect-auto md:group-data-[span=wide]/product-tile:h-[calc((100cqw-3*var(--gap))/4)] md:group-data-[span=wide]/product-tile:[--cutout-height:66cqh] md:group-data-[span=wide]/product-tile:[--cutout-width:1.5cqh] lg:*:data-[slot=badge]:top-3 lg:*:data-[slot=badge]:left-3 lg:*:data-[slot=colour-dots]:bottom-4 lg:*:data-[slot=colour-dots]:left-4",
  {
    variants: {
      align: {
        bottom: "items-end *:data-[slot=cutout]:mb-[max(15cqh,--spacing(11))]",
        top: "items-start",
      },
    },
    defaultVariants: { align: "bottom" },
  }
)

/* `top` is for a product that hangs from the ceiling. */
function ProductTileMedia({
  className,
  tone,
  align,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof productTileMediaVariants> & { tone?: Tone }) {
  return (
    <div
      data-slot="product-tile-media"
      className={cn(
        productTileMediaVariants({ align }),
        tone && tones[tone],
        className
      )}
      {...props}
    />
  )
}

/* The whole photo as one button. It draws nothing of its own, so a locked one does not change the photo. */
function ProductTileQuickView({
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "children" | "aria-label"> & {
  "aria-label": string
}) {
  return (
    <button
      type="button"
      data-slot="product-tile-quick-view"
      className={cn(
        "absolute inset-0 rounded-[inherit] corner focus-visible:inset-ring-8 focus-visible:inset-ring-background focus-visible:-outline-offset-4 enabled:cursor-zoom-in",
        className
      )}
      {...props}
    />
  )
}

/* On the corner of the photo. With a mouse it shows when the tile is under it, when it has the focus, or when something in it is pressed. */
function ProductTileActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="product-tile-actions"
      className={cn(
        "absolute top-1 right-1 flex flex-col gap-1 transition-opacity duration-200 ease-out *:focus-visible:ring-6 *:focus-visible:ring-background lg:top-3 lg:right-3 [@media(hover:hover)]:not-group-hover/product-tile:not-focus-within:not-has-aria-pressed:opacity-0",
        className
      )}
      {...props}
    />
  )
}

function ProductTileTitle({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  const link = useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          "relative underline-offset-4 after:absolute after:inset-x-0 after:-inset-y-3 hover:underline",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "product-tile-title" },
  })
  return (
    <h3 className="mt-3 text-base leading-snug font-semibold wrap-anywhere md:mt-3.5 md:text-lg">
      {link}
    </h3>
  )
}

function ProductTileMeta({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="product-tile-meta"
      className={cn(
        "mt-0.5 text-sm leading-snug text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

function ProductTileAdd({
  className,
  label,
  added,
  onAddedEnd,
  children,
  ...props
}: Omit<React.ComponentProps<"button">, "children"> & {
  label?: string
  added?: boolean
  onAddedEnd?: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      data-slot="product-tile-add"
      data-added={added ? "true" : undefined}
      onAnimationEnd={(event) => {
        if (event.animationName === "added-hold") onAddedEnd?.()
      }}
      className={cn(
        "relative isolate z-2 inline-flex control-sm min-w-(--control-height) shrink-0 items-center justify-center rounded-control border border-transparent bg-background px-2.5 text-sm font-semibold whitespace-nowrap text-foreground outline-offset-2 transition-[background-color,color] duration-150 ease-out select-none group-hover/product-tile:bg-primary group-hover/product-tile:text-primary-foreground hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring active:bg-primary-active disabled:cursor-not-allowed disabled:opacity-50 in-data-[surface=tone]:bg-field data-[added=true]:animate-[added-hold_1.4s_linear] data-[added=true]:bg-primary data-[added=true]:text-primary-foreground data-[added=true]:hover:bg-primary-hover md:control md:min-w-(--control-height) md:px-3 forced-colors:border-[ButtonBorder] forced-colors:focus-visible:outline-[Highlight]",
        className
      )}
      {...props}
    >
      <span className="relative grid size-5 shrink-0 place-items-center [&_svg]:size-5">
        {children}
      </span>
      {label && (
        <span data-slot="add-label" className="max-md:hidden">
          {label}
        </span>
      )}
    </button>
  )
}

export {
  ProductTile,
  ProductTileMedia,
  ProductTileQuickView,
  ProductTileActions,
  ProductTileAdd,
  ProductTileTitle,
  ProductTileMeta,
}
