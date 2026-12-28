import { useMutation } from "@tanstack/react-query"
import { validationLogic } from "@workspace/core/form/create-app-form"
import { newAccountSchema, newPasswordSchema } from "@workspace/db/user"
import { FieldGroup } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"
import { useRef } from "react"
import { z } from "zod/mini"

import { fieldErrors, useAppForm } from "@/components/form"
import { m } from "@/paraglide/messages"
import {
  createAccountMutation,
  lockAccountMutation,
  resetPasswordMutation,
  updateAccountMutation,
} from "../queries"
import { accountChangeSchema } from "../schemas"
import type { Account, AccountChange, NewAccount } from "../schemas"
import {
  AccountDialog,
  AccountDialogFooter,
  AccountError,
} from "./account-dialog"

type Props = { account: Account; onClose: () => void }

const roleChoices = () => [
  { value: "staff", label: m.role_staff() },
  { value: "owner", label: m.role_owner() },
]

const refusedEmail = (error: unknown) =>
  fieldErrors<"email">(error, {
    email: { email_taken: m.accounts_email_taken() },
  })

function finish(title: string, onClose: () => void) {
  toast.add({ type: "success", title })
  onClose()
}

const noAccount: NewAccount = {
  name: "",
  email: "",
  role: "staff",
  password: "",
}

export function NewAccountDialog({ onClose }: Pick<Props, "onClose">) {
  const create = useMutation(createAccountMutation)
  const submitted = useRef(noAccount)
  const form = useAppForm({
    defaultValues: noAccount,
    validationLogic,
    validators: {
      onDynamic: newAccountSchema,
      onSubmitAsync: async () => {
        try {
          await create.mutateAsync(submitted.current)
        } catch (error) {
          const fields = refusedEmail(error)
          return fields && { fields }
        }
        finish(m.accounts_added(), onClose)
        return undefined
      },
    },
  })

  return (
    <AccountDialog
      title={m.accounts_add()}
      isBusy={create.isPending}
      onClose={onClose}
    >
      <form.AppForm>
        <form.Form
          onSubmitCapture={() => {
            create.reset()
            submitted.current = form.state.values
          }}
        >
          <FieldGroup>
            <form.AppField name="name">
              {(field) => (
                <field.TextField label={m.accounts_name()} autoComplete="off" />
              )}
            </form.AppField>
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  label={m.accounts_email()}
                  type="email"
                  autoComplete="off"
                />
              )}
            </form.AppField>
            <form.AppField name="role">
              {(field) => (
                <field.ChoiceField
                  label={m.accounts_role()}
                  choices={roleChoices()}
                />
              )}
            </form.AppField>
            <form.AppField name="password">
              {(field) => (
                <field.PasswordField
                  label={m.accounts_password()}
                  hint={m.accounts_password_hint()}
                  showLabel={m.form_show_password()}
                  hideLabel={m.form_hide_password()}
                  autoComplete="new-password"
                />
              )}
            </form.AppField>
            {create.isError && !refusedEmail(create.error) && (
              <AccountError error={create.error} />
            )}
            <AccountDialogFooter isBusy={create.isPending}>
              <form.SubmitButton pending={create.isPending}>
                {m.accounts_add()}
              </form.SubmitButton>
            </AccountDialogFooter>
          </FieldGroup>
        </form.Form>
      </form.AppForm>
    </AccountDialog>
  )
}

export function EditAccountDialog({
  account,
  isOwn,
  onClose,
}: Props & { isOwn: boolean }) {
  const update = useMutation(updateAccountMutation)
  const { id, name, role } = account
  const defaultValues: AccountChange = { id, name, role }
  const submitted = useRef(defaultValues)
  const form = useAppForm({
    defaultValues,
    validationLogic,
    validators: { onDynamic: accountChangeSchema },
    onSubmit: () => {
      update.mutate(submitted.current, {
        onSuccess: () => {
          finish(m.accounts_changed(), onClose)
        },
      })
    },
  })

  return (
    <AccountDialog
      title={m.accounts_edit_title({ name })}
      isBusy={update.isPending}
      onClose={onClose}
    >
      <form.AppForm>
        <form.Form
          onSubmitCapture={() => {
            update.reset()
            submitted.current = form.state.values
          }}
        >
          <FieldGroup>
            <form.AppField name="name">
              {(field) => (
                <field.TextField label={m.accounts_name()} autoComplete="off" />
              )}
            </form.AppField>
            {!isOwn && (
              <form.AppField name="role">
                {(field) => (
                  <field.ChoiceField
                    label={m.accounts_role()}
                    choices={roleChoices()}
                  />
                )}
              </form.AppField>
            )}
            {update.isError && <AccountError error={update.error} />}
            <AccountDialogFooter isBusy={update.isPending}>
              <form.SubmitButton pending={update.isPending}>
                {m.accounts_save()}
              </form.SubmitButton>
            </AccountDialogFooter>
          </FieldGroup>
        </form.Form>
      </form.AppForm>
    </AccountDialog>
  )
}

export function ResetPasswordDialog({ account, onClose }: Props) {
  const reset = useMutation(resetPasswordMutation)
  const submitted = useRef({ password: "" })
  const { id, name } = account
  const form = useAppForm({
    defaultValues: { password: "" },
    validationLogic,
    validators: { onDynamic: z.object({ password: newPasswordSchema }) },
    onSubmit: () => {
      reset.mutate(
        { id, ...submitted.current },
        {
          onSuccess: () => {
            finish(m.accounts_reset_done(), onClose)
          },
        }
      )
    },
  })

  return (
    <AccountDialog
      title={m.accounts_reset_title({ name })}
      text={m.accounts_reset_text({ name })}
      isBusy={reset.isPending}
      onClose={onClose}
    >
      <form.AppForm>
        <form.Form
          onSubmitCapture={() => {
            reset.reset()
            submitted.current = form.state.values
          }}
        >
          <FieldGroup>
            <form.AppField name="password">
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
            {reset.isError && <AccountError error={reset.error} />}
            <AccountDialogFooter isBusy={reset.isPending}>
              <form.SubmitButton pending={reset.isPending}>
                {m.accounts_reset()}
              </form.SubmitButton>
            </AccountDialogFooter>
          </FieldGroup>
        </form.Form>
      </form.AppForm>
    </AccountDialog>
  )
}

const lockTexts = {
  lock: {
    title: m.accounts_lock_title,
    text: m.accounts_lock_text,
    action: m.accounts_lock,
    done: m.accounts_locked_done,
  },
  unlock: {
    title: m.accounts_unlock_title,
    text: m.accounts_unlock_text,
    action: m.accounts_unlock,
    done: m.accounts_unlocked_done,
  },
}

export function LockAccountDialog({ account, onClose }: Props) {
  const lock = useMutation(lockAccountMutation)
  const { id, name, isLocked } = account
  const texts = lockTexts[isLocked ? "unlock" : "lock"]
  const form = useAppForm({
    onSubmit: () => {
      lock.mutate(
        { id, isLocked: !isLocked },
        {
          onSuccess: () => {
            finish(texts.done(), onClose)
          },
        }
      )
    },
  })

  return (
    <AccountDialog
      title={texts.title({ name })}
      text={texts.text({ name })}
      isBusy={lock.isPending}
      onClose={onClose}
    >
      <form.AppForm>
        <form.Form onSubmitCapture={lock.reset}>
          <FieldGroup>
            {lock.isError && <AccountError error={lock.error} />}
            <AccountDialogFooter isBusy={lock.isPending}>
              <form.SubmitButton pending={lock.isPending}>
                {texts.action()}
              </form.SubmitButton>
            </AccountDialogFooter>
          </FieldGroup>
        </form.Form>
      </form.AppForm>
    </AccountDialog>
  )
}
