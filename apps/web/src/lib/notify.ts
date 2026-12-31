import type * as toastParts from "@workspace/ui/components/toast"
import { flushSync } from "react-dom"

type ToastParts = typeof toastParts

const changes = new EventTarget()
let parts: ToastParts | undefined

export const readToastParts = () => parts
export function watchToastParts(onChange: () => void) {
  const stop = new AbortController()
  changes.addEventListener("change", onChange, stop)
  return () => stop.abort()
}

export async function notify({
  title,
  action,
}: {
  title: string
  action?: { label: string; run: () => void }
}) {
  const loaded = await import("@workspace/ui/components/toast")
  if (!parts)
    flushSync(() => {
      parts = loaded
      changes.dispatchEvent(new Event("change"))
    })
  const id = loaded.toast.add({
    title,
    ...(action && {
      actionProps: {
        children: action.label,
        onClick: () => {
          action.run()
          loaded.toast.close(id)
        },
      },
    }),
  })
}
