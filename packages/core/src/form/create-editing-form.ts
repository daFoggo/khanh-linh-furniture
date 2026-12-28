import { createFormHook } from "@tanstack/react-form"

import { ChoiceField } from "./components/choice-field"
import {
  PasswordField,
  TextField,
  fieldContext,
  formContext,
} from "./components/fields"
import { Form, SubmitButton } from "./components/form"
import { TextareaField } from "./components/textarea-field"
import { configureForm } from "./create-app-form"
import type { FormTexts } from "./create-app-form"

export function createEditingForm(texts: FormTexts) {
  const { useAppForm } = createFormHook({
    fieldContext,
    formContext,
    fieldComponents: { PasswordField, TextField, ChoiceField, TextareaField },
    formComponents: { Form, SubmitButton },
  })
  return { useAppForm, fieldErrors: configureForm(texts) }
}
