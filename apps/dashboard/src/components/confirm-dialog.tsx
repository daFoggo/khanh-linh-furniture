import type { ReactNode } from "react"

import { useAppForm } from "@/components/form"
import { WorkDialog, WorkDialogFooter } from "@/components/work-dialog"

export function ConfirmDialog({
  title,
  text,
  action,
  isBusy,
  failure,
  error,
  onConfirm,
  onClose,
}: {
  title: string
  text: string
  action: string
  isBusy: boolean
  failure: unknown
  error: ReactNode
  onConfirm: () => void
  onClose: () => void
}) {
  const form = useAppForm({ onSubmit: onConfirm })

  return (
    <WorkDialog
      title={title}
      text={text}
      isBusy={isBusy}
      failure={failure}
      onClose={onClose}
    >
      <form.AppForm>
        <form.Form>
          {error}
          <WorkDialogFooter isBusy={isBusy}>
            <form.SubmitButton pending={isBusy}>{action}</form.SubmitButton>
          </WorkDialogFooter>
        </form.Form>
      </form.AppForm>
    </WorkDialog>
  )
}
