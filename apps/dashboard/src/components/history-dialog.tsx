import type { Action, Revision } from "@workspace/db/history"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { DialogBody } from "@workspace/ui/components/dialog"
import {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemGroupItem,
  ItemTitle,
} from "@workspace/ui/components/item"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import { Spinner } from "@workspace/ui/components/spinner"
import { useState } from "react"
import type { ReactNode } from "react"

import { WorkDialog, WorkDialogFooter } from "@/components/work-dialog"
import { formatTime } from "@/lib/format-time"
import { m } from "@/paraglide/messages"

const actionNames: Record<Action, () => string> = {
  created: m.history_created,
  saved: m.history_saved,
  hidden: m.history_hidden,
  shown: m.history_shown,
  published: m.history_published,
  restored: m.history_restored,
}

export function HistoryDialog({
  title,
  revisions,
  isBusy,
  failure,
  error,
  renderRestoreError,
  renderContent,
  onRestore,
  onClose,
}: {
  title: string
  revisions: Revision[] | undefined
  isBusy: boolean
  failure: unknown
  error: ReactNode
  renderRestoreError: (version: number) => ReactNode
  renderContent: (version: number, actions: ReactNode) => ReactNode
  onRestore: (revision: { from: number; version: number }) => void
  onClose: () => void
}) {
  const [opened, setOpened] = useState<number>()
  const current = revisions?.[0]?.version

  return (
    <WorkDialog
      title={title}
      size="lg"
      isBusy={isBusy}
      failure={failure}
      onClose={onClose}
    >
      <DialogBody>
        {error}
        {!revisions && !error && <SkeletonText label={m.loading()} />}
        {revisions && (
          <ItemGroup>
            {revisions.map(({ version, action, by, at }) => (
              <ItemGroupItem key={version} variant="row">
                <ItemContent>
                  <ItemTitle>
                    {actionNames[action]()}
                    {version === current && (
                      <Badge variant="secondary">{m.history_current()}</Badge>
                    )}
                  </ItemTitle>
                  <ItemDescription>
                    {m.history_by({
                      name: by ?? m.history_system(),
                      time: formatTime(at),
                    })}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-expanded={version === opened}
                    aria-label={
                      version === opened
                        ? undefined
                        : m.history_view_of({ time: formatTime(at) })
                    }
                    onClick={() => {
                      setOpened(version === opened ? undefined : version)
                    }}
                  >
                    {version === opened ? m.history_close() : m.history_view()}
                  </Button>
                </ItemActions>
                {version === opened && (
                  <ItemFooter>
                    <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
                      {renderContent(
                        version,
                        current !== undefined && version !== current && (
                          <>
                            {renderRestoreError(version)}
                            <Button
                              variant="outline"
                              disabled={isBusy}
                              focusableWhenDisabled
                              onClick={() => {
                                onRestore({ from: version, version: current })
                              }}
                            >
                              {isBusy && <Spinner variant="shapes" />}
                              {m.history_restore()}
                            </Button>
                          </>
                        )
                      )}
                    </div>
                  </ItemFooter>
                )}
              </ItemGroupItem>
            ))}
          </ItemGroup>
        )}
      </DialogBody>
      <WorkDialogFooter isBusy={isBusy} closeLabel={m.dialog_close()} />
    </WorkDialog>
  )
}
