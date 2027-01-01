import { useMutation, useQuery } from "@tanstack/react-query"
import { ApiError } from "@workspace/core/errors/api-error"
import { Button } from "@workspace/ui/components/button"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import type { ReactNode } from "react"

import { FormError } from "@/components/form-error"
import { HistoryDialog } from "@/components/history-dialog"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import {
  oldSettingQuery,
  restoreSettingMutation,
  settingHistoryQuery,
} from "../queries"
import type { SettingKey } from "../schemas"
import { SettingError } from "./setting-error"
import { SettingSummary } from "./setting-summary"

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

function OldSetting({
  settingKey,
  version,
  children,
}: {
  settingKey: SettingKey
  version: number
  children: ReactNode
}) {
  const old = useQuery(oldSettingQuery({ key: settingKey, version }))
  if (old.data) {
    return (
      <>
        <SettingSummary settingKey={settingKey} value={old.data} />
        {children}
      </>
    )
  }
  if (isUnreadable(old.error)) return <SettingError error={old.error} />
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

export function SettingHistoryDialog({
  settingKey,
  title,
  onRestored,
  onClose,
}: {
  settingKey: SettingKey
  title: string
  onRestored: () => void
  onClose: () => void
}) {
  const history = useQuery(settingHistoryQuery(settingKey))
  const restore = useMutation(restoreSettingMutation)

  return (
    <HistoryDialog
      title={m.history_title({ name: title })}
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
          <SettingError
            error={restore.error}
            unanswered={m.history_unanswered()}
          />
        )
      }
      renderContent={(version, actions) => (
        <OldSetting settingKey={settingKey} version={version}>
          {actions}
        </OldSetting>
      )}
      onRestore={(revision) => {
        restore.mutate(
          { key: settingKey, ...revision },
          {
            onSuccess: () => {
              onRestored()
              finish(m.history_done(), onClose)
            },
          }
        )
      }}
      onClose={onClose}
    />
  )
}
