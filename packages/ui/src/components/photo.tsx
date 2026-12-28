import { cn } from "@workspace/ui/lib/utils"

/* A photo that fills its place. `focusX` and `focusY` are the point, in percent, that stays in view when the edges are cut off. A browser draws `after` only on a broken photo: it covers the icon, but not in Safari. */
function Photo({
  className,
  focusX = 50,
  focusY = 50,
  alt,
  ...props
}: Omit<React.ComponentProps<"img">, "style" | "alt" | "width" | "height"> & {
  alt: string
  width: number
  height: number
  focusX?: number
  focusY?: number
}) {
  return (
    <img
      data-slot="photo"
      loading="lazy"
      alt={alt}
      style={{ objectPosition: `${focusX}% ${focusY}%` }}
      className={cn(
        "relative size-full rounded-[inherit] bg-photo object-cover text-transparent outline-1 -outline-offset-1 outline-outline-image corner after:absolute after:inset-0 after:bg-photo",
        className
      )}
      {...props}
    />
  )
}

export { Photo }
