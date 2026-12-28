import { useMutation } from "@tanstack/react-query"
import { PageHeading } from "@workspace/core/components/page-heading"
import { ApiError } from "@workspace/core/errors/api-error"
import { validationLogic } from "@workspace/core/form/create-app-form"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Field, FieldGroup } from "@workspace/ui/components/field"
import { Frame } from "@workspace/ui/components/frame"
import { Page } from "@workspace/ui/components/page"
import { toast } from "@workspace/ui/components/toast"
import { useRef } from "react"

import { fieldErrors, useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"
import { changePasswordMutation } from "../queries"
import { passwordChangeSchema } from "../schemas"
import type { PasswordChange } from "../schemas"

const refused = (error: unknown) =>
  fieldErrors<keyof PasswordChange>(error, {
    current: { wrong_password: m.password_wrong() },
    next: {},
  })

const failure = (error: unknown) =>
  error instanceof ApiError && error.code === "too_many_tries"
    ? m.password_blocked()
    : m.password_failed()

const empty = { current: "", next: "" }

export function PasswordPage() {
  const change = useMutation(changePasswordMutation)
  const submitted = useRef(empty)
  const form = useAppForm({
    defaultValues: empty,
    validationLogic,
    validators: {
      onDynamic: passwordChangeSchema,
      onSubmitAsync: async ({ formApi }) => {
        try {
          await change.mutateAsync(submitted.current)
        } catch (error) {
          const fields = refused(error)
          return fields && { fields }
        }
        formApi.reset()
        toast.add({ type: "success", title: m.password_changed() })
        return undefined
      },
    },
  })

  return (
    <Page>
      <PageHeading title={m.password_title()} lead={m.password_lead()} />
      <Frame>
        <Card>
          <CardContent>
            <form.AppForm>
              <form.Form
                onSubmitCapture={() => {
                  change.reset()
                  submitted.current = form.state.values
                }}
              >
                <FieldGroup>
                  <form.AppField name="current">
                    {(field) => (
                      <field.PasswordField
                        label={m.password_current()}
                        showLabel={m.form_show_password()}
                        hideLabel={m.form_hide_password()}
                        autoComplete="current-password"
                      />
                    )}
                  </form.AppField>
                  <form.AppField name="next">
                    {(field) => (
                      <field.PasswordField
                        label={m.password_new()}
                        hint={m.password_new_hint()}
                        showLabel={m.form_show_password()}
                        hideLabel={m.form_hide_password()}
                        autoComplete="new-password"
                      />
                    )}
                  </form.AppField>
                  {change.isError && !refused(change.error) && (
                    <FormError
                      error={change.error}
                      fallback={failure(change.error)}
                      unanswered={m.password_unanswered()}
                    />
                  )}
                  <Field orientation="horizontal">
                    <form.SubmitButton pending={change.isPending}>
                      {m.password_save()}
                    </form.SubmitButton>
                  </Field>
                </FieldGroup>
              </form.Form>
            </form.AppForm>
          </CardContent>
        </Card>
      </Frame>
    </Page>
  )
}
