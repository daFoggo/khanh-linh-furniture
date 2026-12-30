import * as React from "react"
import { ChosenMark } from "@workspace/ui/components/choice"
import { tones, type Tone } from "@workspace/ui/lib/tone"
import { cn } from "@workspace/ui/lib/utils"

const GalleryContext = React.createContext<{
  at: number
  setAt: (index: number) => void
  stage: React.RefObject<HTMLDivElement | null>
  photosKey: string
} | null>(null)

function useGallery() {
  const gallery = React.useContext(GalleryContext)
  if (!gallery) throw new Error("This part belongs in a ProductGallery.")
  return gallery
}

/* The photos of one product on its tone. The app gives it a height. Another `photosKey` means other photos: it goes back to the first. */
function ProductGallery({
  className,
  tone,
  photosKey,
  ...props
}: React.ComponentProps<"div"> & { tone?: Tone; photosKey: string }) {
  const stage = React.useRef<HTMLDivElement>(null)
  const [at, setAt] = React.useState(0)
  return (
    <GalleryContext value={{ at, setAt, stage, photosKey }}>
      <div
        data-slot="product-gallery"
        className={cn(
          "relative overflow-hidden rounded-panel bg-tone corner has-data-[slot=product-gallery-thumbs]:[--thumbs:--spacing(12)] *:data-[slot=badge]:absolute *:data-[slot=badge]:top-4 *:data-[slot=badge]:left-4",
          tone && tones[tone],
          className
        )}
        {...props}
      />
    </GalleryContext>
  )
}

/* A row to swipe, also without JavaScript. */
function ProductGalleryStage({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { stage, setAt, photosKey } = useGallery()
  const shown = React.useRef(photosKey)
  React.useLayoutEffect(() => {
    if (shown.current === photosKey) return
    shown.current = photosKey
    stage.current?.scrollTo({ left: 0, behavior: "instant" })
  }, [stage, photosKey])
  return (
    <div
      ref={stage}
      data-slot="product-gallery-stage"
      onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => {
        if (clientWidth > 0) setAt(Math.round(scrollLeft / clientWidth))
      }}
      className={cn(
        "flex size-full snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain rounded-[inherit]",
        className
      )}
      {...props}
    />
  )
}

/* Holds a `Cutout` or a `Photo`. A `Cutout` stands above the small photos, a `Photo` lies under them. `top` is for a product that hangs from the ceiling. */
function ProductGallerySlide({
  className,
  align = "center",
  ...props
}: React.ComponentProps<"div"> & { align?: "center" | "top" }) {
  return (
    <div
      data-slot="product-gallery-slide"
      data-align={align}
      className={cn(
        "[container-type:size] relative grid size-full shrink-0 snap-start place-items-center pb-(--thumbs) text-foreground forced-color-adjust-none [--cutout-height:66cqh] [--cutout-width:0.76cqw] data-[align=top]:items-start *:data-[slot=photo]:absolute *:data-[slot=photo]:inset-0",
        className
      )}
      {...props}
    />
  )
}

function ProductGalleryCaption({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="product-gallery-caption"
      className={cn(
        "absolute inset-x-20 top-4 mx-auto w-fit rounded-control bg-background px-3 py-1.5 text-center text-sm leading-snug font-medium",
        className
      )}
      {...props}
    />
  )
}

/* Pass the name of the row as `aria-label`. */
function ProductGalleryThumbs({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="product-gallery-thumbs"
      className={cn(
        "absolute inset-x-0 bottom-0 flex [scrollbar-width:none] gap-2 overflow-x-auto overscroll-x-contain p-4",
        className
      )}
      {...props}
    />
  )
}

function ProductGalleryThumb({
  className,
  index,
  children,
  ...props
}: Omit<React.ComponentProps<"button">, "aria-label"> & {
  "aria-label": string
  index: number
}) {
  const { at, stage } = useGallery()
  return (
    <button
      type="button"
      data-slot="product-gallery-thumb"
      aria-pressed={at === index}
      onClick={() =>
        stage.current?.scrollTo({
          left: index * stage.current.clientWidth,
          behavior: "instant",
        })
      }
      className={cn(
        "[container-type:size] relative grid size-14 shrink-0 place-items-center rounded-xl border border-transparent bg-background outline-offset-2 [--cutout-height:72cqh] [--cutout-width:0.84cqw] transition-control focus-visible:outline-2 focus-visible:outline-ring enabled:hover:bg-tone-2 enabled:active:rounded-lg aria-pressed:rounded-3xl aria-pressed:enabled:hover:bg-background md:size-16",
        className
      )}
      {...props}
    >
      {children}
      <ChosenMark />
    </button>
  )
}

export {
  ProductGallery,
  ProductGalleryStage,
  ProductGallerySlide,
  ProductGalleryCaption,
  ProductGalleryThumbs,
  ProductGalleryThumb,
}
