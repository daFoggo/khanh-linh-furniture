import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"

/* why: an edge for forced colors. The cut takes a border away, so what is inside takes the same cut, 2 px further in */
const shapeVariants = cva(
  "block transition-[clip-path,background-color,rotate,scale] duration-300 ease-springy in-chosen:scale-110 in-[:is(a,button):active]:scale-95 forced-colors:bg-[CanvasText] forced-colors:forced-color-adjust-none",
  {
    variants: {
      shape: {
        circle: "shape-circle",
        cookie4: "shape-cookie4",
        cookie6: "shape-cookie6",
        cookie9: "shape-cookie9",
        cookie12: "shape-cookie12",
        sunny: "shape-sunny",
        clover: "shape-clover",
        flower: "shape-flower",
        pentagon: "shape-pentagon",
        gem: "shape-gem",
      },
      /* A turn is one step of the symmetry of the shape, so that it comes to rest straight. */
      active: {
        circle: "engaged:shape-circle",
        cookie4: "engaged:rotate-90 engaged:shape-cookie4",
        cookie6: "engaged:rotate-60 engaged:shape-cookie6",
        cookie9: "engaged:rotate-40 engaged:shape-cookie9",
        cookie12: "engaged:rotate-30 engaged:shape-cookie12",
        sunny: "engaged:rotate-45 engaged:shape-sunny",
        clover: "engaged:rotate-90 engaged:shape-clover",
        flower: "engaged:rotate-45 engaged:shape-flower",
        pentagon: "engaged:shape-pentagon",
        gem: "engaged:shape-gem",
      },
      variant: {
        backdrop:
          "absolute inset-0 -z-1 bg-tone-2 forced-colors:after:absolute forced-colors:after:inset-0.5 forced-colors:after:bg-[Canvas] forced-colors:after:shape-inherit engaged:bg-tone-3 forced-colors:engaged:bg-[CanvasText]",
        clip: "size-full forced-colors:p-0.5 forced-colors:*:shape-inherit engaged:rotate-0",
      },
    },
  }
)

type ShapeName = NonNullable<VariantProps<typeof shapeVariants>["shape"]>

/* "backdrop" lies behind the text or the photo of a parent that is `relative isolate`. "clip" cuts what is inside it, such as a photo. `active` is the shape it takes while the link or button around it is under the mouse, has the focus or is chosen. */
function Shape({
  className,
  shape,
  active,
  variant = "backdrop",
  ...props
}: React.ComponentProps<"span"> & {
  shape: ShapeName
  active?: ShapeName
  variant?: "backdrop" | "clip"
}) {
  return (
    <span
      data-slot="shape"
      aria-hidden={variant === "backdrop" || undefined}
      className={cn(shapeVariants({ shape, active, variant }), className)}
      {...props}
    />
  )
}

export { Shape, type ShapeName }
