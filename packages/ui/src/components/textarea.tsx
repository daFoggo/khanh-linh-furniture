import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-28 w-full field-box px-3.75 py-2.5 text-base text-foreground",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
