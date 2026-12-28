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

import { m } from "@/paraglide/messages"

export function WorkDialog({
  title,
  text,
  size,
  isBusy,
  onClose,
  children,
}: {
  title: string
  text?: string
  size?: "default" | "lg"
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
      <DialogContent size={size} showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {text && <DialogDescription>{text}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export function WorkDialogFooter({
  isBusy,
  closeLabel = m.dialog_cancel(),
  children,
}: {
  isBusy: boolean
  closeLabel?: string
  children?: ReactNode
}) {
  return (
    <DialogFooter>
      <DialogClose disabled={isBusy} render={<Button variant="outline" />}>
        {closeLabel}
      </DialogClose>
      {children}
    </DialogFooter>
  )
}
