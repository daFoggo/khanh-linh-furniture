import { useMutation, useQuery } from "@tanstack/react-query"
import { ApiError } from "@workspace/core/errors/api-error"
import { Button } from "@workspace/ui/components/button"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import type { ReactNode } from "react"

import { FormError } from "@/components/form-error"
import { HistoryDialog } from "@/components/history-dialog"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import { faqHistoryQuery, oldFaqQuery, restoreFaqMutation } from "../queries"
import type { FaqVersion, SavedFaq } from "../schemas"
import { FaqError } from "./faq-error"
import { FaqText } from "./faq-text"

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

function OldFaq({ children, ...faq }: FaqVersion & { children: ReactNode }) {
  const old = useQuery(oldFaqQuery(faq))
  if (old.data) {
    return (
      <>
        <FaqText {...old.data} />
        {children}
      </>
    )
  }
  if (isUnreadable(old.error)) return <FaqError error={old.error} />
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

export function FaqHistoryDialog({
  faq: { id, question, isHidden },
  onClose,
}: {
  faq: SavedFaq
  onClose: () => void
}) {
  const history = useQuery(faqHistoryQuery(id))
  const restore = useMutation(restoreFaqMutation)

  return (
    <HistoryDialog
      title={m.history_title({ name: question })}
      revisions={history.data}
      isBusy={restore.isPending}
      failure={restore.error}
      error={
        history.isError && (
          <ReadFailure
            text={m.history_failed()}
            error={history.error}
            onRetry={() => {
              void history.refetch()
            }}
          />
        )
      }
      renderRestoreError={(version) =>
        restore.isError &&
        restore.variables.from === version && (
          <FaqError error={restore.error} unanswered={m.history_unanswered()} />
        )
      }
      renderContent={(version, actions) => (
        <OldFaq id={id} version={version}>
          {actions}
        </OldFaq>
      )}
      onRestore={(revision) => {
        restore.mutate(
          { id, ...revision },
          {
            onSuccess: () => {
              finish(
                isHidden ? m.history_done_hidden() : m.history_done(),
                onClose
              )
            },
          }
        )
      }}
      onClose={onClose}
    />
  )
}
