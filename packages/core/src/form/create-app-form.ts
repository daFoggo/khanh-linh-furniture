import {
  createFormHook,
  revalidateLogic,
  useSelector,
} from "@tanstack/react-form"
import type { AnyFormApi } from "@tanstack/react-form"
import { z } from "zod/mini"

import { ApiError } from "../errors/api-error"
import {
  PasswordField,
  TextField,
  fieldContext,
  formContext,
} from "./components/fields"
import { Form, SubmitButton } from "./components/form"

export type FormTexts = {
  required: () => string
  tooShort: (limit: { min: number }) => string
  tooLong: (limit: { max: number }) => string
  email: () => string
  invalid: () => string
  codes?: Record<string, () => string>
}

export const validationLogic = revalidateLogic({ mode: "change" })

export function configureForm(texts: FormTexts) {
  z.config({
    customError: (issue) => {
      const isText = "origin" in issue && issue.origin === "string"
      if (issue.code === "too_small" && isText && issue.minimum === 1) {
        return texts.required()
      }
      if (issue.code === "too_small" && isText) {
        return texts.tooShort({ min: Number(issue.minimum) })
      }
      if (issue.code === "too_big" && isText) {
        return texts.tooLong({ max: Number(issue.maximum) })
      }
      if (issue.code === "invalid_format" && issue.format === "email") {
        return texts.email()
      }
      if (issue.code === "custom") {
        const text = texts.codes?.[String(issue.params?.code)]
        if (text) return text()
      }
      return texts.invalid()
    },
  })

  return <Name extends string>(
    error: unknown,
    messages: Record<Name, Record<string, string>>
  ) => {
    if (!(error instanceof ApiError)) return undefined
    const { status, code = "", fields } = error
    const errors: Partial<Record<Name, { message: string }>> = {}
    for (const name in messages) {
      if (fields.length > 0 && !fields.includes(name)) continue
      const message =
        messages[name][code] ??
        messages[name][status] ??
        (fields.includes(name) ? texts.invalid() : undefined)
      if (message) errors[name] = { message }
    }
    return Object.keys(errors).length > 0 ? errors : undefined
  }
}

export function createAppForm(texts: FormTexts) {
  const { useAppForm } = createFormHook({
    fieldContext,
    formContext,
    fieldComponents: { PasswordField, TextField },
    formComponents: { Form, SubmitButton },
  })
  return { useAppForm, fieldErrors: configureForm(texts) }
}

export const useIsDirty = ({ store }: AnyFormApi) =>
  useSelector(
    store,
    (state: { isDefaultValue: boolean }) => !state.isDefaultValue
  )
