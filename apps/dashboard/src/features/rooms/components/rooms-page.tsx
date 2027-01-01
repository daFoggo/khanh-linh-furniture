import { IconDots, IconHome, IconPlus } from "@tabler/icons-react"
import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { photoUrl } from "@workspace/db/photo-sizes"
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
import { Photo } from "@workspace/ui/components/photo"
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
import { moveRoomMutation, roomProductsQuery, roomsQuery } from "../queries"
import type { RoomMove, RoomProductOption, SavedRoom } from "../schemas"
import { RoomError } from "./room-error"
import { EditRoomDialog, HideRoomDialog, NewRoomDialog } from "./room-forms"
import { RoomHistoryDialog } from "./room-history"
import { RoomStatus } from "./room-status"

type Action = "edit" | "hide" | "history"
type Work = "new" | { action: Action; room: SavedRoom }

export function RoomsPage() {
  const { data: rooms } = useSuspenseQuery(roomsQuery)
  const { data: products } = useSuspenseQuery(roomProductsQuery)
  const [workWindow, open] = useWork((work: Work, onClose) => (
    <RoomWork work={work} products={products} onClose={onClose} />
  ))
  const move = useMutation(moveRoomMutation)
  const hydrated = useHydrated()
  const movedTo = rooms.findIndex(({ id }) => id === move.variables?.id)
  const moved = move.isSuccess && rooms[movedTo]

  return (
    <Page>
      <PageHeading title={m.rooms_heading()} lead={m.rooms_lead()}>
        <Button
          disabled={!hydrated}
          onClick={() => {
            open("new")
          }}
        >
          <IconPlus aria-hidden="true" data-icon="inline-start" />
          {m.rooms_add()}
        </Button>
      </PageHeading>
      {move.isError && (
        <RoomError error={move.error} unanswered={m.rooms_move_unanswered()} />
      )}
      <SpokenStatus>
        {moved && m.rooms_moved({ name: moved.name, place: movedTo + 1 })}
      </SpokenStatus>
      <Card>
        <CardContent>
          {rooms.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <IconHome aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{m.rooms_empty()}</EmptyTitle>
                <EmptyDescription>{m.rooms_empty_text()}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table aria-label={m.rooms_heading()}>
              <TableHeader>
                <TableRow>
                  <TableHead className="max-md:sr-only">
                    {m.rooms_name()}
                  </TableHead>
                  <TableHead className="max-md:hidden">
                    {m.rooms_products()}
                  </TableHead>
                  <TableHead className="max-md:hidden">
                    {m.rooms_status()}
                  </TableHead>
                  <TableHead className="max-md:sr-only">
                    <VisuallyHidden>{m.rooms_edit()}</VisuallyHidden>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rooms.map((room, place) => (
                  <RoomRow
                    key={room.id}
                    room={room}
                    isFirst={place === 0}
                    isLast={place === rooms.length - 1}
                    onAction={(action) => {
                      open({ action, room })
                    }}
                    onMove={(direction) => {
                      move.mutate({ id: room.id, direction })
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

function RoomRow({
  room: { name, slug, photoId, photo, alt, focusX, focusY, products, isHidden },
  isFirst,
  isLast,
  onAction,
  onMove,
}: {
  room: SavedRoom
  isFirst: boolean
  isLast: boolean
  onAction: (action: Action) => void
  onMove: (direction: RoomMove["direction"]) => void
}) {
  const hydrated = useHydrated()
  const inPhoto = products.filter((item) => item.inPhoto).length
  const suggested = products.length - inPhoto
  const countText = m.rooms_count({ inPhoto, suggested })
  const slugText = `/theo-phong/${slug}`

  return (
    <TableRow>
      <TableHead scope="row" wrap>
        <div className="flex items-center gap-3">
          <div className="size-12 shrink-0 overflow-hidden rounded-md bg-muted">
            <Photo
              src={photoUrl(photoId, Math.min(400, photo.width))}
              alt={alt}
              width={photo.width}
              height={photo.height}
              focusX={focusX}
              focusY={focusY}
            />
          </div>
          <div className="min-w-0">
            <TableRowButton
              aria-haspopup="dialog"
              disabled={!hydrated}
              onClick={() => {
                onAction("edit")
              }}
            >
              {name}
            </TableRowButton>
            <TableNote>{slugText}</TableNote>
          </div>
        </div>
        <TableNote className="md:hidden">{countText}</TableNote>
        <TableNote className="md:hidden">
          <RoomStatus isHidden={isHidden} />
        </TableNote>
      </TableHead>
      <TableCell className="max-md:hidden">
        <span className="tabular-nums">{countText}</span>
      </TableCell>
      <TableCell className="max-md:hidden">
        <RoomStatus isHidden={isHidden} />
      </TableCell>
      <TableCell>
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={m.rooms_menu({ name })}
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
                {m.rooms_edit()}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isFirst}
                onClick={() => {
                  onMove("up")
                }}
              >
                {m.rooms_up()}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isLast}
                onClick={() => {
                  onMove("down")
                }}
              >
                {m.rooms_down()}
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
                {isHidden ? m.rooms_show() : m.rooms_hide()}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}

function RoomWork({
  work,
  products,
  onClose,
}: {
  work: Work
  products: RoomProductOption[]
  onClose: () => void
}) {
  if (work === "new")
    return <NewRoomDialog products={products} onClose={onClose} />
  const { action, room } = work
  if (action === "history") {
    return (
      <RoomHistoryDialog room={room} products={products} onClose={onClose} />
    )
  }
  if (action === "hide") {
    return <HideRoomDialog room={room} onClose={onClose} />
  }
  return <EditRoomDialog room={room} products={products} onClose={onClose} />
}
