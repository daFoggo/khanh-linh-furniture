import { createEditingForm } from "@workspace/core/form/create-editing-form"

import { m } from "@/paraglide/messages"

export const { useAppForm, fieldErrors } = createEditingForm({
  required: m.form_required,
  tooShort: m.form_too_short,
  tooLong: m.form_too_long,
  email: m.form_email,
  invalid: m.form_invalid,
  codes: {
    "unknown-mark": m.form_unknown_mark,
    "days-out-of-order": m.form_days_out_of_order,
    "hours-out-of-order": m.form_hours_out_of_order,
    "invalid-holiday": m.form_invalid_holiday,
  },
})
