import { cn } from "@workspace/ui/lib/utils"
import { IconLoader } from "@tabler/icons-react"

/* "shapes" is the mark of the shop. It is for a wait of a whole page, from 40 px up: smaller, the shapes are a blot. It waits 400 ms, so that a quick answer shows no flash. */
function Spinner({
  className,
  variant = "default",
  label,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & {
  variant?: "default" | "shapes"
  /* What a screen reader hears. Leave it out when the text beside it says so. */
  label?: string
}) {
  return (
    <span
      data-slot="spinner"
      data-variant={variant}
      {...(label
        ? { role: "status", "aria-label": label }
        : { "aria-hidden": true })}
      className={cn(
        "inline-block size-5 shrink-0",
        variant === "shapes" &&
          "animate-appear before:block before:size-full before:animate-shapes before:bg-current motion-reduce:before:animate-breathe forced-colors:before:bg-[CanvasText] forced-colors:before:forced-color-adjust-none",
        className
      )}
      {...props}
    >
      {variant === "default" && (
        <IconLoader className="size-full animate-spin" />
      )}
    </span>
  )
}

export { Spinner }
