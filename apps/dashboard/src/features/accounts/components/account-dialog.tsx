import { ApiError } from "@workspace/core/errors/api-error"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import type { ReactNode } from "react"

import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"

export function AccountDialog({
  title,
  text,
  isBusy,
  onClose,
  children,
}: {
  title: string
  text?: string
  isBusy: boolean
  onClose: () => void
  children: ReactNode
}) {
  return (
    <Dialog
      defaultOpen
      onOpenChange={(isOpen, { cancel }) => {
        if (isBusy && !isOpen) cancel()
      }}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) onClose()
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {text && <DialogDescription>{text}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export function AccountDialogFooter({
  isBusy,
  children,
}: {
  isBusy: boolean
  children: ReactNode
}) {
  return (
    <DialogFooter>
      <DialogClose disabled={isBusy} render={<Button variant="outline" />}>
        {m.accounts_cancel()}
      </DialogClose>
      {children}
    </DialogFooter>
  )
}

export function AccountError({ error }: { error: unknown }) {
  const isLastOwner = error instanceof ApiError && error.code === "last_owner"
  return (
    <FormError
      error={error}
      fallback={isLastOwner ? m.accounts_last_owner() : m.accounts_failed()}
      unanswered={m.accounts_unanswered()}
    />
  )
}
