import { ApiError } from "@workspace/core/errors/api-error"

import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"

function fallback(error: unknown) {
  if (!(error instanceof ApiError)) return m.save_failed()
  if (error.code === "stale") return m.stale_again()
  return error.code === "unreadable" ? m.history_unreadable() : m.save_failed()
}

export function FaqError({
  error,
  unanswered = m.save_unanswered(),
}: {
  error: unknown
  unanswered?: string
}) {
  return (
    <FormError
      error={error}
      fallback={fallback(error)}
      unanswered={unanswered}
    />
  )
}
