import type { ErrorComponentProps } from "@tanstack/react-router"
import { ApiError } from "@workspace/core/errors/api-error"
import { DefaultError as SharedDefaultError } from "@workspace/core/errors/components/default-error"

import { m } from "@/paraglide/messages"

export function DefaultError({ error }: ErrorComponentProps) {
  const isNotOpen = error instanceof ApiError && error.code === "not-open"
  return (
    <SharedDefaultError
      error={error}
      texts={{
        forbiddenTitle: m.error_forbidden_title(),
        forbiddenText: m.error_forbidden_text(),
        offlineTitle: m.error_offline_title(),
        offlineText: m.error_offline_text(),
        unavailableTitle: isNotOpen ? m.not_open_title() : m.closed_title(),
        unavailableText: isNotOpen
          ? m.not_open_text()
          : m.error_unavailable_text(),
        title: m.error_title(),
        text: m.error_text(),
        reference: m.error_reference(),
        retry: m.error_retry(),
        home: m.error_home(),
      }}
    />
  )
}
