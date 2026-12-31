import { cn } from "@workspace/ui/lib/utils"

/* A photo that fills its place. `focusX` and `focusY` are the point, in percent, that stays in view when the edges are cut off. A browser draws `after` only on a broken photo: it covers the icon, but not in Safari. */
function Photo({
  className,
  focusX = 50,
  focusY = 50,
  variant = "outline",
  alt,
  ...props
}: Omit<React.ComponentProps<"img">, "style" | "alt" | "width" | "height"> & {
  alt: string
  width: number
  height: number
  focusX?: number
  focusY?: number
  variant?: "outline" | "plain"
}) {
  return (
    <img
      data-slot="photo"
      loading="lazy"
      alt={alt}
      style={{ objectPosition: `${focusX}% ${focusY}%` }}
      className={cn(
        "relative size-full rounded-[inherit] bg-photo object-cover text-transparent corner after:absolute after:inset-0 after:bg-photo",
        variant === "outline" &&
          "outline-1 -outline-offset-1 outline-outline-image",
        className
      )}
      {...props}
    />
  )
}

/* A photo of a scene in its own place, with words on it when it needs some. The app gives the shape. `tile` is for a close-up taken on white: the white takes the grey of the tile, so no box shows in it. */
function PhotoFigure({
  className,
  surface = "photo",
  ...props
}: React.ComponentProps<"figure"> & { surface?: "photo" | "tile" }) {
  return (
    <figure
      data-slot="photo-figure"
      data-surface={surface}
      className={cn(
        "relative min-w-0 overflow-hidden rounded-tile corner",
        surface === "tile" &&
          "isolate bg-tone **:data-[slot=photo]:mix-blend-multiply **:data-[slot=photo]:outline-0",
        className
      )}
      {...props}
    />
  )
}

function PhotoCaption({
  className,
  ...props
}: React.ComponentProps<"figcaption">) {
  return (
    <figcaption
      data-slot="photo-caption"
      className={cn(
        "absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-control bg-background px-3 py-1.5 text-sm leading-snug font-medium",
        className
      )}
      {...props}
    />
  )
}

export { Photo, PhotoFigure, PhotoCaption }
