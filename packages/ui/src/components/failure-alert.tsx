import * as React from "react"
import { IconAlertCircle } from "@tabler/icons-react"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"

const show = (alert: HTMLElement | null) => {
  alert?.scrollIntoView({ block: "nearest" })
}

/* A failure may appear far from what the person pressed, so it comes into view. */
function FailureAlert({ children }: { children: React.ReactNode }) {
  return (
    <Alert ref={show} variant="destructive">
      <IconAlertCircle aria-hidden="true" />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

export { FailureAlert }
