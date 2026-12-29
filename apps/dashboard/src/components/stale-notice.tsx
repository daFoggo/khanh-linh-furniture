import { IconInfoCircle } from "@tabler/icons-react"
import { ApiError } from "@workspace/core/errors/api-error"
import {
  Alert,
  AlertDescription,
  AlertRegion,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { use } from "react"
import type { ReactNode } from "react"

import { UnsureContext } from "@/components/work-dialog"
import { m } from "@/paraglide/messages"

export const isStale = (error: unknown) =>
  error instanceof ApiError && error.code === "stale"

export function StaleNotice({
  isUnread,
  onShow,
}: {
  isUnread: boolean
  onShow: () => void
}) {
  const savedText = use(UnsureContext) ? m.stale_text_unsure() : m.stale_text()

  return (
    <Alert>
      <IconInfoCircle aria-hidden="true" />
      <AlertTitle>{m.stale_title()}</AlertTitle>
      <AlertDescription>
        {isUnread ? m.stale_unread() : savedText}
      </AlertDescription>
      <div className="pt-1">
        <Button variant="secondary" onClick={onShow}>
          {m.stale_show()}
        </Button>
      </div>
    </Alert>
  )
}

const focus = (element: HTMLElement | null) => {
  element?.focus({ preventScroll: true })
  element?.scrollIntoView({ block: "start" })
}

export function NewerVersion({ children }: { children: ReactNode }) {
  return (
    <AlertRegion label={m.stale_newer()} ref={focus}>
      <AlertTitle>{m.stale_newer()}</AlertTitle>
      <AlertDescription>{m.stale_newer_text()}</AlertDescription>
      {children}
    </AlertRegion>
  )
}
