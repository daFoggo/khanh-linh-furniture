import { FieldGroup } from "@workspace/ui/components/field"
import type { ReactNode } from "react"

import { useAppForm } from "@/components/form"
import { WorkDialog, WorkDialogFooter } from "@/components/work-dialog"

export function ConfirmDialog({
  title,
  text,
  action,
  isBusy,
  error,
  onConfirm,
  onClose,
}: {
  title: string
  text: string
  action: string
  isBusy: boolean
  error: ReactNode
  onConfirm: () => void
  onClose: () => void
}) {
  const form = useAppForm({ onSubmit: onConfirm })

  return (
    <WorkDialog title={title} text={text} isBusy={isBusy} onClose={onClose}>
      <form.AppForm>
        <form.Form>
          <FieldGroup>
            {error}
            <WorkDialogFooter isBusy={isBusy}>
              <form.SubmitButton pending={isBusy}>{action}</form.SubmitButton>
            </WorkDialogFooter>
          </FieldGroup>
        </form.Form>
      </form.AppForm>
    </WorkDialog>
  )
}
