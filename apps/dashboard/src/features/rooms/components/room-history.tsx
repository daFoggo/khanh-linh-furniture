import { useMutation, useQuery } from "@tanstack/react-query"
import { ApiError } from "@workspace/core/errors/api-error"
import { Button } from "@workspace/ui/components/button"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import type { ReactNode } from "react"

import { FormError } from "@/components/form-error"
import { HistoryDialog } from "@/components/history-dialog"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import { oldRoomQuery, restoreRoomMutation, roomHistoryQuery } from "../queries"
import type { RoomProductOption, RoomVersion, SavedRoom } from "../schemas"
import { RoomError } from "./room-error"
import { RoomSummary } from "./room-summary"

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

function OldRoom({
  products,
  children,
  ...room
}: RoomVersion & {
  products: RoomProductOption[]
  children: ReactNode
}) {
  const old = useQuery(oldRoomQuery(room))
  if (old.data) {
    return (
      <>
        <RoomSummary
          room={old.data.room}
          photo={old.data.photo}
          products={products}
        />
        {children}
      </>
    )
  }
  if (isUnreadable(old.error)) return <RoomError error={old.error} />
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

export function RoomHistoryDialog({
  room: { id, name, isHidden },
  products,
  onClose,
}: {
  room: SavedRoom
  products: RoomProductOption[]
  onClose: () => void
}) {
  const history = useQuery(roomHistoryQuery(id))
  const restore = useMutation(restoreRoomMutation)

  return (
    <HistoryDialog
      title={m.history_title({ name })}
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
          <RoomError
            error={restore.error}
            unanswered={m.history_unanswered()}
          />
        )
      }
      renderContent={(version, actions) => (
        <OldRoom id={id} version={version} products={products}>
          {actions}
        </OldRoom>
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
