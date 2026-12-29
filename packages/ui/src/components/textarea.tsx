import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-28 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/(--field-ring) focus-visible:outline-hidden disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive aria-invalid:focus-visible:inset-ring aria-invalid:focus-visible:ring-destructive/(--field-ring) aria-invalid:focus-visible:inset-ring-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
