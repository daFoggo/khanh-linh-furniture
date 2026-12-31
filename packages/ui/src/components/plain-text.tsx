import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

/* Text that a person typed: it keeps its line breaks, and a long word never widens the page. */
function PlainText({
  className,
  weight = "normal",
  size = "default",
  ...props
}: React.ComponentProps<"p"> & {
  weight?: "normal" | "medium"
  size?: "default" | "lg"
}) {
  return (
    <p
      data-slot="plain-text"
      data-weight={weight}
      data-size={size}
      className={cn(
        "text-sm wrap-anywhere whitespace-pre-line text-foreground data-[size=lg]:max-w-prose data-[size=lg]:text-base data-[weight=medium]:font-medium",
        className
      )}
      {...props}
    />
  )
}

/* A long address breaks before a dot or the @, not inside a word. */
function EmailText({ children }: { children: string }) {
  const [first, ...rest] = children.split(/(?=[.@])/)
  return (
    <>
      {first}
      {rest.map((part, place) => (
        <React.Fragment key={`${place}${part}`}>
          <wbr />
          {part}
        </React.Fragment>
      ))}
    </>
  )
}

export { EmailText, PlainText }
