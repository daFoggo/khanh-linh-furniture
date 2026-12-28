import { createEditingForm } from "@workspace/core/form/create-editing-form"

import { m } from "@/paraglide/messages"

export const { useAppForm, fieldErrors } = createEditingForm({
  required: m.form_required,
  tooShort: m.form_too_short,
  tooLong: m.form_too_long,
  email: m.form_email,
  invalid: m.form_invalid,
  codes: { "unknown-mark": m.form_unknown_mark },
})
