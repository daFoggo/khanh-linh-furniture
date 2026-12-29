import { IconDots, IconMessageQuestion, IconPlus } from "@tabler/icons-react"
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
import { useState } from "react"

import { m } from "@/paraglide/messages"
import { faqsQuery, moveFaqMutation } from "../queries"
import type { FaqMove, SavedFaq } from "../schemas"
import { FaqError } from "./faq-error"
import { EditFaqDialog, HideFaqDialog, NewFaqDialog } from "./faq-forms"
import { FaqHistoryDialog } from "./faq-history"
import { FaqStatus } from "./faq-status"

type Action = "edit" | "hide" | "history"
type Work = "new" | { action: Action; faq: SavedFaq } | null

export function FaqsPage() {
  const { data: faqs } = useSuspenseQuery(faqsQuery)
  const [work, setWork] = useState<Work>(null)
  const move = useMutation(moveFaqMutation)
  const hydrated = useHydrated()
  const movedTo = faqs.findIndex(({ id }) => id === move.variables?.id)
  const moved = move.isSuccess && faqs[movedTo]

  return (
    <Page>
      <PageHeading title={m.faqs_title()} lead={m.faqs_lead()}>
        <Button
          disabled={!hydrated}
          onClick={() => {
            setWork("new")
          }}
        >
          <IconPlus aria-hidden="true" data-icon="inline-start" />
          {m.faqs_add()}
        </Button>
      </PageHeading>
      {move.isError && (
        <FaqError error={move.error} unanswered={m.faqs_move_unanswered()} />
      )}
      <SpokenStatus>
        {moved &&
          m.faqs_moved({ question: moved.question, place: movedTo + 1 })}
      </SpokenStatus>
      <Card>
        <CardContent>
          {faqs.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <IconMessageQuestion aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{m.faqs_empty()}</EmptyTitle>
                <EmptyDescription>{m.faqs_empty_text()}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table aria-label={m.faqs_title()}>
              <TableHeader>
                <TableRow>
                  <TableHead className="max-md:sr-only">
                    {m.faqs_question()}
                  </TableHead>
                  <TableHead className="max-md:hidden">
                    {m.faqs_status()}
                  </TableHead>
                  <TableHead className="max-md:sr-only">
                    <VisuallyHidden>{m.faqs_edit()}</VisuallyHidden>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {faqs.map((faq, place) => (
                  <FaqRow
                    key={faq.id}
                    faq={faq}
                    isFirst={place === 0}
                    isLast={place === faqs.length - 1}
                    onAction={(action) => {
                      setWork({ action, faq })
                    }}
                    onMove={(direction) => {
                      move.mutate({ id: faq.id, direction })
                    }}
                  />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <FaqWork
        work={work}
        onClose={() => {
          setWork(null)
        }}
      />
    </Page>
  )
}

function FaqRow({
  faq: { question, isHidden },
  isFirst,
  isLast,
  onAction,
  onMove,
}: {
  faq: SavedFaq
  isFirst: boolean
  isLast: boolean
  onAction: (action: Action) => void
  onMove: (direction: FaqMove["direction"]) => void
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
          {question}
        </TableRowButton>
        <TableNote className="md:hidden">
          <FaqStatus isHidden={isHidden} />
        </TableNote>
      </TableHead>
      <TableCell className="max-md:hidden">
        <FaqStatus isHidden={isHidden} />
      </TableCell>
      <TableCell>
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={m.faqs_menu({ question })}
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
                {m.faqs_edit()}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isFirst}
                onClick={() => {
                  onMove("up")
                }}
              >
                {m.faqs_up()}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isLast}
                onClick={() => {
                  onMove("down")
                }}
              >
                {m.faqs_down()}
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
                {isHidden ? m.faqs_show() : m.faqs_hide()}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}

function FaqWork({ work, onClose }: { work: Work; onClose: () => void }) {
  if (!work) return null
  if (work === "new") return <NewFaqDialog onClose={onClose} />
  const { action, faq } = work
  if (action === "history") {
    return <FaqHistoryDialog faq={faq} onClose={onClose} />
  }
  if (action === "hide") return <HideFaqDialog faq={faq} onClose={onClose} />
  return <EditFaqDialog faq={faq} onClose={onClose} />
}
