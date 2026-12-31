import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

import { IconChevronDown } from "@tabler/icons-react"

/* The list of the browser, for a form that must also work without JavaScript. It looks like a quiet button, because it stands in a row of them. Elsewhere take `Select`. */
function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <div
      className={cn("relative w-fit max-w-full", className)}
      data-slot="native-select-wrapper"
    >
      <select
        data-slot="native-select"
        className="control-sm w-full min-w-0 cursor-pointer appearance-none rounded-control border border-transparent bg-secondary py-0.75 pr-9 pl-3.75 text-base font-semibold text-secondary-foreground outline-offset-2 transition-control hover:bg-field-hover focus-visible:outline-2 focus-visible:outline-ring sm:text-sm"
        {...props}
      />
      <IconChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 stroke-3 text-muted-foreground"
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  )
}

function NativeSelectOption({
  className,
  ...props
}: React.ComponentProps<"option">) {
  return (
    <option
      data-slot="native-select-option"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  )
}

export { NativeSelect, NativeSelectOption }
