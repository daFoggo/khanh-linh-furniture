import { useMutation } from "@tanstack/react-query"
import { FailureAlert } from "@workspace/ui/components/failure-alert"
import { validationLogic } from "@workspace/core/form/create-app-form"
import { FieldGroup } from "@workspace/ui/components/field"
import { useRef } from "react"

import { useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"
import { signInMutation } from "../queries"
import { signInSchema } from "../schemas"

export function PasswordForm({ returnTo }: { returnTo: string }) {
  const signIn = useMutation(signInMutation(returnTo))
  const submitted = useRef({ email: "", password: "" })
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic,
    validators: { onDynamic: signInSchema },
    onSubmit: () => {
      signIn.mutate(submitted.current)
    },
  })

  return (
    <form.AppForm>
      <form.Form
        onSubmitCapture={() => {
          signIn.reset()
          submitted.current = form.state.values
        }}
      >
        <FieldGroup>
          <form.AppField name="email">
            {(field) => (
              <field.TextField
                label={m.login_email()}
                placeholder={m.login_email_example()}
                type="email"
                autoComplete="username"
              />
            )}
          </form.AppField>
          <form.AppField name="password">
            {(field) => (
              <field.PasswordField
                label={m.login_password()}
                placeholder={m.login_password_example()}
                showLabel={m.form_show_password()}
                hideLabel={m.form_hide_password()}
                autoComplete="current-password"
              />
            )}
          </form.AppField>
          {signIn.data === "rejected" && (
            <FailureAlert>{m.login_rejected()}</FailureAlert>
          )}
          {signIn.data === "blocked" && (
            <FailureAlert>{m.login_blocked()}</FailureAlert>
          )}
          {signIn.isError && (
            <FormError
              error={signIn.error}
              fallback={m.login_failed()}
              unanswered={m.login_failed()}
            />
          )}
          <form.SubmitButton
            pending={signIn.isPending || signIn.data === "done"}
          >
            {m.login_title()}
          </form.SubmitButton>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  )
}
