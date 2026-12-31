import { useMutation, useQuery } from "@tanstack/react-query"
import { ApiError } from "@workspace/core/errors/api-error"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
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
import { Button } from "@workspace/ui/components/button"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import { useState } from "react"
import type { ReactNode } from "react"

import { FormError } from "@/components/form-error"
import { HistoryDialog } from "@/components/history-dialog"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import {
  oldProductQuery,
  productHistoryQuery,
  restoreProductMutation,
} from "../queries"
import type { ProductVersion } from "../schemas"
import { ProductError } from "./product-error"
import { ProductSummary } from "./product-summary"

function ReadFailure({
  text,
  error,
  onRetry,
}: {
  text: string
  error: unknown
  onRetry: () => void
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      <FormError error={error} fallback={text} unanswered={text} />
      <Button variant="secondary" onClick={onRetry}>
        {m.error_retry()}
      </Button>
    </div>
  )
}

const isUnreadable = (error: unknown) =>
  error instanceof ApiError && error.code === "unreadable"

function OldProduct({
  children,
  ...target
}: ProductVersion & { children: ReactNode }) {
  const old = useQuery(oldProductQuery(target))
  if (old.data) {
    return (
      <>
        <ProductSummary product={old.data} />
        {children}
      </>
    )
  }
  if (isUnreadable(old.error)) return <ProductError error={old.error} />
  if (old.isError) {
    return (
      <ReadFailure
        text={m.history_old_failed()}
        error={old.error}
        onRetry={() => {
          void old.refetch()
        }}
      />
    )
  }
  return <SkeletonText label={m.loading()} />
}

export function ProductHistoryDialog({
  id,
  name,
  isHidden,
  isDirty = false,
  onRestored,
  onClose,
}: {
  id: number
  name: string
  isHidden: boolean
  isDirty?: boolean
  onRestored?: () => Promise<boolean>
  onClose: () => void
}) {
  const history = useQuery(productHistoryQuery(id))
  const restore = useMutation(restoreProductMutation)
  const [confirming, setConfirming] = useState<{
    from: number
    version: number
  } | null>(null)
  const [reloadFailed, setReloadFailed] = useState(false)

  const runRestore = (revision: { from: number; version: number }) => {
    setReloadFailed(false)
    restore.mutate(
      { id, ...revision },
      {
        onSuccess: () => {
          if (!onRestored) {
            finish(
              isHidden ? m.history_done_hidden() : m.history_done(),
              onClose
            )
            return
          }
          const run = async () => {
            const ok = await onRestored()
            if (ok) {
              finish(
                isHidden ? m.history_done_hidden() : m.history_done(),
                onClose
              )
            } else {
              setReloadFailed(true)
            }
          }
          void run()
        },
      }
    )
  }

  return (
    <>
      <HistoryDialog
        title={m.history_title({ name })}
        revisions={history.data}
        isBusy={restore.isPending}
        failure={restore.error}
        error={
          (reloadFailed || history.isError) && (
            <>
              {reloadFailed && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {m.products_restore_reload_failed()}
                  </AlertDescription>
                </Alert>
              )}
              {history.isError && (
                <ReadFailure
                  text={m.history_failed()}
                  error={history.error}
                  onRetry={() => {
                    void history.refetch()
                  }}
                />
              )}
            </>
          )
        }
        renderRestoreError={(version) =>
          restore.isError &&
          restore.variables.from === version && (
            <ProductError
              error={restore.error}
              unanswered={m.history_unanswered()}
            />
          )
        }
        renderContent={(version, actions) => (
          <OldProduct id={id} version={version}>
            {actions}
          </OldProduct>
        )}
        onRestore={(revision) => {
          if (isDirty) setConfirming(revision)
          else runRestore(revision)
        }}
        onClose={onClose}
      />
      <AlertDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{m.products_restore_title()}</AlertDialogTitle>
            <AlertDialogDescription>
              {m.products_restore_confirm()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{m.dialog_cancel()}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const pending = confirming
                setConfirming(null)
                if (pending) runRestore(pending)
              }}
            >
              {m.history_restore()}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
