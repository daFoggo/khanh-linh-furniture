import { ApiError } from "@workspace/core/errors/api-error"

import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"

export function AccountError({
  error,
  unanswered = m.save_unanswered(),
}: {
  error: unknown
  unanswered?: string
}) {
  const isLastOwner = error instanceof ApiError && error.code === "last_owner"
  return (
    <FormError
      error={error}
      fallback={isLastOwner ? m.accounts_last_owner() : m.save_failed()}
      unanswered={unanswered}
    />
  )
}
