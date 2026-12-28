import { cutoutBox } from "@workspace/ui/lib/cutout"
import { cn } from "@workspace/ui/lib/utils"

type Size = { width: number; height: number }

/* A product without its background. A browser draws `after` only on a broken photo: it covers the icon and the cut words, but not in Safari, which keeps its icon. `frame` is where it stands in the photo, in thousandths; `width` and `height` are the real size of the photo; `scale` is its width in percent of what the parent gives. The parent is a size container and may set `--cutout-width` (one percent of the width) and `--cutout-height` (the most it may be high). */
function Cutout({
  className,
  frame,
  scale = 100,
  alt,
  width,
  height,
  ...props
}: Omit<React.ComponentProps<"img">, "style" | "alt" | keyof Size> &
  Size & {
    alt: string
    frame: Size & { x: number; y: number }
    scale?: number
  }) {
  const box = cutoutBox(frame, { width, height })
  return (
    <span
      data-slot="cutout"
      className={cn("relative block shrink-0 overflow-hidden", className)}
      style={{
        ...box.frame,
        width: `min(${scale} * var(--cutout-width, 1cqw), ${box.frame.aspectRatio} * var(--cutout-height, 100cqh))`,
      }}
    >
      <img
        loading="lazy"
        alt={alt}
        width={width}
        height={height}
        className="absolute max-w-none text-transparent after:absolute after:inset-0 after:bg-tone"
        style={box.image}
        {...props}
      />
    </span>
  )
}

export { Cutout }
