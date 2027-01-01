import { ApiError } from "@workspace/core/errors/api-error"
import { use } from "react"

import { FormError } from "@/components/form-error"
import { UnsureContext } from "@/components/work-drawer"
import { m } from "@/paraglide/messages"

function fallback(error: unknown, isUnsure: boolean) {
  if (!(error instanceof ApiError)) return m.save_failed()
  if (error.code === "stale") {
    return isUnsure ? m.stale_again_unsure() : m.stale_again()
  }
  if (error.code === "slug-taken") return m.rooms_slug_taken()
  if (error.code === "missing-photo") return m.rooms_missing_photo()
  if (error.code === "missing-product") return m.rooms_missing_product()
  return error.code === "unreadable" ? m.history_unreadable() : m.save_failed()
}

export function RoomError({
  error,
  unanswered = m.save_unanswered(),
}: {
  error: unknown
  unanswered?: string
}) {
  const isUnsure = use(UnsureContext)
  return (
    <FormError
      error={error}
      fallback={fallback(error, isUnsure)}
      unanswered={unanswered}
    />
  )
}
