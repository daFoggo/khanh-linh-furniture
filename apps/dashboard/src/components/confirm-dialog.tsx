import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import type { ReactNode } from "react"

import { useAppForm } from "@/components/form"
import {
  UnsureContext,
  useOpenUntil,
  useUnsure,
} from "@/components/work-drawer"
import { m } from "@/paraglide/messages"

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
  const isUnsure = useUnsure(failure)
  const dialog = useOpenUntil({ isHeld: isBusy, onClose })

  return (
    <AlertDialog {...dialog}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <form.AppForm>
          <form.Form>
            <UnsureContext value={isUnsure}>{error}</UnsureContext>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isBusy}>
                {m.dialog_cancel()}
              </AlertDialogCancel>
              <form.SubmitButton pending={isBusy}>{action}</form.SubmitButton>
            </AlertDialogFooter>
          </form.Form>
        </form.AppForm>
      </AlertDialogContent>
    </AlertDialog>
  )
}
