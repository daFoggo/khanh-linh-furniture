import { useMutation, useQuery } from "@tanstack/react-query"
import { Button } from "@workspace/ui/components/button"
import { SkeletonText } from "@workspace/ui/components/skeleton"

import { FormError } from "@/components/form-error"
import { HistoryDialog } from "@/components/history-dialog"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import { faqHistoryQuery, oldFaqQuery, restoreFaqMutation } from "../queries"
import type { FaqVersion, SavedFaq } from "../schemas"
import { FaqError } from "./faq-error"
import { FaqText } from "./faq-text"

function ReadFailure({
  error,
  onRetry,
}: {
  error: unknown
  onRetry: () => void
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      <FormError
        error={error}
        fallback={m.history_failed()}
        unanswered={m.history_failed()}
      />
      <Button variant="outline" onClick={onRetry}>
        {m.error_retry()}
      </Button>
    </div>
  )
}

function OldFaq(props: FaqVersion) {
  const old = useQuery(oldFaqQuery(props))
  if (old.data) return <FaqText {...old.data} />
  if (old.isError) return <FaqError error={old.error} />
  return <SkeletonText label={m.loading()} />
}

export function FaqHistoryDialog({
  faq: { id, question },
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
      error={
        restore.isError ? (
          <FaqError error={restore.error} />
        ) : (
          history.isError && (
            <ReadFailure
              error={history.error}
              onRetry={() => {
                void history.refetch()
              }}
            />
          )
        )
      }
      renderContent={(version) => <OldFaq id={id} version={version} />}
      onRestore={(revision) => {
        restore.mutate(
          { id, ...revision },
          {
            onSuccess: () => {
              finish(m.history_done(), onClose)
            },
          }
        )
      }}
      onClose={onClose}
    />
  )
}
