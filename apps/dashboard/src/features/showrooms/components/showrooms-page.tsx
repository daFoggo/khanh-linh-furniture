import { IconDots, IconMapPin, IconPlus } from "@tabler/icons-react"
import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Page } from "@workspace/ui/components/page"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableNote,
  TableRow,
  TableRowButton,
} from "@workspace/ui/components/table"
import {
  SpokenStatus,
  VisuallyHidden,
} from "@workspace/ui/components/visually-hidden"

import { useWork } from "@/components/use-work"
import { m } from "@/paraglide/messages"
import { moveShowroomMutation, showroomsQuery } from "../queries"
import type { SavedShowroom, ShowroomMove } from "../schemas"
import { ShowroomError } from "./showroom-error"
import {
  EditShowroomDialog,
  HideShowroomDialog,
  NewShowroomDialog,
} from "./showroom-forms"
import { ShowroomHistoryDialog } from "./showroom-history"
import { ShowroomStatus } from "./showroom-status"

type Action = "edit" | "hide" | "history"
type Work = "new" | { action: Action; showroom: SavedShowroom }

export function ShowroomsPage() {
  const { data: showrooms } = useSuspenseQuery(showroomsQuery)
  const [workWindow, open] = useWork((work: Work, onClose) => (
    <ShowroomWork work={work} onClose={onClose} />
  ))
  const move = useMutation(moveShowroomMutation)
  const hydrated = useHydrated()
  const movedTo = showrooms.findIndex(({ id }) => id === move.variables?.id)
  const moved = move.isSuccess && showrooms[movedTo]

  return (
    <Page>
      <PageHeading title={m.showrooms_title()} lead={m.showrooms_lead()}>
        <Button
          disabled={!hydrated}
          onClick={() => {
            open("new")
          }}
        >
          <IconPlus aria-hidden="true" data-icon="inline-start" />
          {m.showrooms_add()}
        </Button>
      </PageHeading>
      {move.isError && (
        <ShowroomError
          error={move.error}
          unanswered={m.showrooms_move_unanswered()}
        />
      )}
      <SpokenStatus>
        {moved && m.showrooms_moved({ name: moved.name, place: movedTo + 1 })}
      </SpokenStatus>
      <Card>
        <CardContent>
          {showrooms.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <IconMapPin aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{m.showrooms_empty()}</EmptyTitle>
                <EmptyDescription>{m.showrooms_empty_text()}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table aria-label={m.showrooms_title()}>
              <TableHeader>
                <TableRow>
                  <TableHead className="max-md:sr-only">
                    {m.showrooms_name()}
                  </TableHead>
                  <TableHead className="max-md:hidden">
                    {m.showrooms_address()}
                  </TableHead>
                  <TableHead className="max-md:hidden">
                    {m.showrooms_status()}
                  </TableHead>
                  <TableHead className="max-md:sr-only">
                    <VisuallyHidden>{m.showrooms_edit()}</VisuallyHidden>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {showrooms.map((showroom, place) => (
                  <ShowroomRow
                    key={showroom.id}
                    showroom={showroom}
                    isFirst={place === 0}
                    isLast={place === showrooms.length - 1}
                    onAction={(action) => {
                      open({ action, showroom })
                    }}
                    onMove={(direction) => {
                      move.mutate({ id: showroom.id, direction })
                    }}
                  />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {workWindow}
    </Page>
  )
}

function ShowroomRow({
  showroom: { name, address, isHidden },
  isFirst,
  isLast,
  onAction,
  onMove,
}: {
  showroom: SavedShowroom
  isFirst: boolean
  isLast: boolean
  onAction: (action: Action) => void
  onMove: (direction: ShowroomMove["direction"]) => void
}) {
  const hydrated = useHydrated()

  return (
    <TableRow>
      <TableHead scope="row" wrap>
        <TableRowButton
          aria-haspopup="dialog"
          disabled={!hydrated}
          onClick={() => {
            onAction("edit")
          }}
        >
          {name}
        </TableRowButton>
        <TableNote className="md:hidden">{address}</TableNote>
        <TableNote className="md:hidden">
          <ShowroomStatus isHidden={isHidden} />
        </TableNote>
      </TableHead>
      <TableCell className="max-md:hidden">{address}</TableCell>
      <TableCell className="max-md:hidden">
        <ShowroomStatus isHidden={isHidden} />
      </TableCell>
      <TableCell>
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={m.showrooms_menu({ name })}
                  disabled={!hydrated}
                />
              }
            >
              <IconDots aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuItem
                onClick={() => {
                  onAction("edit")
                }}
              >
                {m.showrooms_edit()}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isFirst}
                onClick={() => {
                  onMove("up")
                }}
              >
                {m.showrooms_up()}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isLast}
                onClick={() => {
                  onMove("down")
                }}
              >
                {m.showrooms_down()}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  onAction("history")
                }}
              >
                {m.history()}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  onAction("hide")
                }}
              >
                {isHidden ? m.showrooms_show() : m.showrooms_hide()}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}

function ShowroomWork({ work, onClose }: { work: Work; onClose: () => void }) {
  if (work === "new") return <NewShowroomDialog onClose={onClose} />
  const { action, showroom } = work
  if (action === "history") {
    return <ShowroomHistoryDialog showroom={showroom} onClose={onClose} />
  }
  if (action === "hide") {
    return <HideShowroomDialog showroom={showroom} onClose={onClose} />
  }
  return <EditShowroomDialog showroom={showroom} onClose={onClose} />
}
