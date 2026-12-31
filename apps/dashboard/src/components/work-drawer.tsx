import { IconInfoCircle } from "@tabler/icons-react"
import { useBlocker } from "@tanstack/react-router"
import { isUnanswered } from "@workspace/core/form/failure-text"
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
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  ResponsiveDrawer,
} from "@workspace/ui/components/drawer"
import { createContext, use, useState } from "react"
import type { ReactNode } from "react"

import { m } from "@/paraglide/messages"

export const UnsureContext = createContext(false)
const EndedContext = createContext(false)

export function useUnsure(failure: unknown) {
  const [isUnsure, setIsUnsure] = useState(false)
  if (!isUnsure && isUnanswered(failure)) setIsUnsure(true)
  return isUnsure
}

export function useOpenUntil({
  isHeld,
  onHeld,
  onClose,
}: {
  isHeld: boolean
  onHeld?: () => void
  onClose: () => void
}) {
  const [open, setOpen] = useState(true)
  return {
    open,
    onOpenChange: (isOpen: boolean, { cancel }: { cancel: () => void }) => {
      if (isOpen || !isHeld) {
        setOpen(isOpen)
        return
      }
      cancel()
      onHeld?.()
    },
    onOpenChangeComplete: (isOpen: boolean) => {
      if (!isOpen) onClose()
    },
  }
}

export function EndedNotice() {
  return (
    <Alert>
      <IconInfoCircle aria-hidden="true" />
      <AlertTitle>{m.ended_title()}</AlertTitle>
      <AlertDescription>{m.ended_text()}</AlertDescription>
      <div className="pt-1">
        <ButtonLink variant="secondary" href="/login" target="_blank">
          {m.ended_sign_in()}
        </ButtonLink>
      </div>
    </Alert>
  )
}

export function WorkDrawer({
  title,
  text,
  size,
  isBusy,
  isDirty = false,
  failure,
  onClose,
  children,
}: {
  title: string
  text?: string
  size?: "default" | "lg"
  isBusy: boolean
  isDirty?: boolean
  failure: unknown
  onClose: () => void
  children: ReactNode
}) {
  const [isAsking, setIsAsking] = useState(false)
  const isUnsure = useUnsure(failure)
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

  const drawer = useOpenUntil({
    isHeld: isBusy || isDirty,
    onHeld: () => {
      setIsAsking(!isBusy)
    },
    onClose,
  })

  return (
    <ResponsiveDrawer {...drawer}>
      <DrawerContent size={size}>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          {text && <DrawerDescription>{text}</DrawerDescription>}
        </DrawerHeader>
        <EndedContext value={hasEnded}>
          <UnsureContext value={isUnsure}>{children}</UnsureContext>
        </EndedContext>
        <AlertDialog open={isAsking} onOpenChange={setIsAsking}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{m.discard_title()}</AlertDialogTitle>
              <AlertDialogDescription>
                {isUnsure ? m.discard_text_unsure() : m.discard_text()}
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
      </DrawerContent>
    </ResponsiveDrawer>
  )
}

export function WorkDrawerBody({ children }: { children: ReactNode }) {
  return (
    <DrawerBody>
      {use(EndedContext) && <EndedNotice />}
      {children}
    </DrawerBody>
  )
}

export function WorkDrawerFooter({
  isBusy,
  closeLabel = m.dialog_cancel(),
  children,
}: {
  isBusy: boolean
  closeLabel?: string
  children?: ReactNode
}) {
  return (
    <DrawerFooter>
      <DrawerClose disabled={isBusy} render={<Button variant="secondary" />}>
        {closeLabel}
      </DrawerClose>
      {children}
    </DrawerFooter>
  )
}
