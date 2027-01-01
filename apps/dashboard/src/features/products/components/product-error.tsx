import { ApiError } from "@workspace/core/errors/api-error"
import { use } from "react"

import { FormError } from "@/components/form-error"
import { UnsureContext } from "@/components/work-drawer"
import { m } from "@/paraglide/messages"
import type { DraftErrorCode } from "../draft"

const draftMessages: Record<DraftErrorCode, () => string> = {
  required: m.form_required,
  invalid: m.form_invalid,
  too_long: () => m.form_too_long({ max: 200 }),
  slug_invalid: m.products_slug_invalid,
  slug_taken: m.products_slug_taken,
  tile_scale_invalid: m.products_tile_scale_invalid,
  colour_duplicate: m.products_colour_duplicate,
  colour_hex_invalid: m.products_colour_hex_invalid,
  size_duplicate: m.products_size_duplicate,
  dimension_invalid: m.products_dimension_invalid,
  price_invalid: m.products_price_invalid,
  lead_days_invalid: m.products_lead_days_invalid,
  no_variant: m.products_no_variant,
  no_main_photo: m.products_no_main_photo,
  no_cutout_main_photo: m.products_no_cutout_main,
  two_main_photos: m.products_two_main_photos,
  focus_invalid: m.products_focus_invalid,
}

export function draftErrorText(code: DraftErrorCode | undefined) {
  return code ? draftMessages[code]() : undefined
}

function fallback(error: unknown, isUnsure: boolean) {
  if (!(error instanceof ApiError)) return m.save_failed()
  switch (error.code) {
    case "stale":
      return isUnsure ? m.stale_again_unsure() : m.stale_again()
    case "slug_taken":
      return m.products_slug_taken()
    case "no_main_photo":
      return m.products_no_main_photo()
    case "no_cutout_main_photo":
      return m.products_no_cutout_main()
    case "no_variant":
      return m.products_no_variant()
    case "unreadable":
      return m.history_unreadable()
    case "not_found":
      return m.error_bad_url_text()
    case undefined:
    default:
      return m.save_failed()
  }
}

export function ProductError({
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
