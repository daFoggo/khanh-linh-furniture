import { useBlocker } from "@tanstack/react-router"
import { isLoadingForOther } from "@workspace/core/request/load-for-other"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { useState } from "react"
import type { ReactNode } from "react"

import { m } from "@/paraglide/messages"
import { localizeHref } from "@/paraglide/runtime"

function EndedNotice() {
  return (
    <Alert>
      <AlertTitle>{m.ended_title()}</AlertTitle>
      <AlertDescription>{m.ended_text()}</AlertDescription>
      <div className="pt-1">
        <ButtonLink
          variant="outline"
          href={localizeHref("/login")}
          target="_blank"
        >
          {m.ended_sign_in()}
        </ButtonLink>
      </div>
    </Alert>
  )
}

export function WorkDialog({
  title,
  text,
  size,
  isBusy,
  isDirty = false,
  onClose,
  children,
}: {
  title: string
  text?: string
  size?: "default" | "lg"
  isBusy: boolean
  isDirty?: boolean
  onClose: () => void
  children: ReactNode
}) {
  const [isAsking, setIsAsking] = useState(false)
  const [hasEnded, setHasEnded] = useState(false)
  const [wasBusy, setWasBusy] = useState(isBusy)
  if (isBusy !== wasBusy) {
    setWasBusy(isBusy)
    if (isBusy) setHasEnded(false)
  }

  useBlocker({
    disabled: !isDirty,
    enableBeforeUnload: () => !isLoadingForOther(),
    shouldBlockFn: ({ next }) => {
      if (next.routeId === "/login") setHasEnded(true)
      else setIsAsking(!isBusy)
      return true
    },
  })

  return (
    <Dialog
      defaultOpen
      onOpenChange={(isOpen, { cancel }) => {
        if (isOpen || !(isBusy || isDirty)) return
        cancel()
        setIsAsking(!isBusy)
      }}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) onClose()
      }}
    >
      <DialogContent size={size}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {text && <DialogDescription>{text}</DialogDescription>}
        </DialogHeader>
        {hasEnded && <EndedNotice />}
        {children}
        <AlertDialog open={isAsking} onOpenChange={setIsAsking}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{m.discard_title()}</AlertDialogTitle>
              <AlertDialogDescription>
                {m.discard_text()}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{m.discard_keep()}</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={onClose}>
                {m.discard()}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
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
