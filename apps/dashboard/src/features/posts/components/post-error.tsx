import { ApiError } from "@workspace/core/errors/api-error"
import { use } from "react"

import { FormError } from "@/components/form-error"
import { UnsureContext } from "@/components/work-drawer"
import { m } from "@/paraglide/messages"

export const refusedTexts: Record<string, () => string> = {
  "slug-taken": m.posts_slug_taken,
  "no-cover": m.posts_no_cover,
  "no-summary": m.posts_no_summary,
  "no-content": m.posts_no_content,
  "missing-photo": m.posts_missing_photo,
  "missing-product": m.posts_missing_product,
  unreadable: m.history_unreadable,
  not_found: m.error_bad_url_text,
}

export function PostError({
  error,
  unanswered = m.save_unanswered(),
}: {
  error: unknown
  unanswered?: string
}) {
  const isUnsure = use(UnsureContext)
  const code = error instanceof ApiError ? error.code : undefined
  const tooLarge = error instanceof ApiError && error.status === 413
  const staleText = isUnsure ? m.stale_again_unsure() : m.stale_again()
  return (
    <FormError
      error={error}
      fallback={
        tooLarge
          ? m.posts_too_large()
          : code === "stale"
            ? staleText
            : (refusedTexts[code ?? ""] ?? m.save_failed)()
      }
      unanswered={unanswered}
    />
  )
}
