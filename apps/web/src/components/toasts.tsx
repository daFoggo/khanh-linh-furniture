import { useSyncExternalStore } from "react"

import { readToastParts, watchToastParts } from "@/lib/notify"
import { m } from "@/paraglide/messages"

export function Toasts() {
  const parts = useSyncExternalStore(
    watchToastParts,
    readToastParts,
    () => undefined
  )
  return (
    parts && (
      <parts.Toaster label={m.toast_region()} closeLabel={m.toast_close()} />
    )
  )
}
