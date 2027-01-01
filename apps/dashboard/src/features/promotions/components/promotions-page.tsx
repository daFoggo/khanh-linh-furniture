import { IconDots, IconPercentage, IconPlus } from "@tabler/icons-react"
import { useSuspenseQuery } from "@tanstack/react-query"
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
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"

import { useWork } from "@/components/use-work"
import { m } from "@/paraglide/messages"
import { promotionProductsQuery, promotionsQuery } from "../queries"
import type { PromotionProductOption, SavedPromotion } from "../schemas"
import {
  EditPromotionDialog,
  HidePromotionDialog,
  NewPromotionDialog,
} from "./promotion-forms"
import { PromotionHistoryDialog } from "./promotion-history"
import { PromotionStatus } from "./promotion-status"
import { formatDay } from "./promotion-summary"

type Action = "edit" | "hide" | "history"
type Work = "new" | { action: Action; promotion: SavedPromotion }

export function PromotionsPage() {
  const { data: promotions } = useSuspenseQuery(promotionsQuery)
  const { data: products } = useSuspenseQuery(promotionProductsQuery)
  const [workWindow, open] = useWork((work: Work, onClose) => (
    <PromotionWork work={work} products={products} onClose={onClose} />
  ))
  const hydrated = useHydrated()

  return (
    <Page>
      <PageHeading title={m.promotions_title()} lead={m.promotions_lead()}>
        <Button
          disabled={!hydrated}
          onClick={() => {
            open("new")
          }}
        >
          <IconPlus aria-hidden="true" data-icon="inline-start" />
          {m.promotions_add()}
        </Button>
      </PageHeading>
      <Card>
        <CardContent>
          {promotions.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <IconPercentage aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{m.promotions_empty()}</EmptyTitle>
                <EmptyDescription>{m.promotions_empty_text()}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table aria-label={m.promotions_title()}>
              <TableHeader>
                <TableRow>
                  <TableHead className="max-md:sr-only">
                    {m.promotions_name()}
                  </TableHead>
                  <TableHead className="max-md:hidden">
                    {m.promotions_percent()}
                  </TableHead>
                  <TableHead className="max-md:hidden">
                    {m.promotions_dates()}
                  </TableHead>
                  <TableHead className="max-md:hidden">
                    {m.promotions_products()}
                  </TableHead>
                  <TableHead className="max-md:hidden">
                    {m.promotions_status()}
                  </TableHead>
                  <TableHead className="max-md:sr-only">
                    <VisuallyHidden>{m.promotions_edit()}</VisuallyHidden>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promotions.map((promotion) => (
                  <PromotionRow
                    key={promotion.id}
                    promotion={promotion}
                    onAction={(action) => {
                      open({ action, promotion })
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

function PromotionRow({
  promotion: { name, percent, startsOn, endsOn, productIds, isHidden, status },
  onAction,
}: {
  promotion: SavedPromotion
  onAction: (action: Action) => void
}) {
  const hydrated = useHydrated()
  const rangeText = `${formatDay(startsOn)} – ${formatDay(endsOn)}`
  const countText = m.promotions_product_count({ count: productIds.length })
  const percentText = `-${percent}%`
  const mobilePrefix = `${percentText} · ${rangeText} · `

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
        <TableNote className="md:hidden">
          {mobilePrefix}
          <span className="whitespace-nowrap">{countText}</span>
        </TableNote>
        <TableNote className="md:hidden">
          <PromotionStatus status={status} />
        </TableNote>
      </TableHead>
      <TableCell className="max-md:hidden">
        <span className="tabular-nums">{percentText}</span>
      </TableCell>
      <TableCell className="max-md:hidden">
        <span className="tabular-nums">{rangeText}</span>
      </TableCell>
      <TableCell className="max-md:hidden">
        <span className="tabular-nums">{countText}</span>
      </TableCell>
      <TableCell className="max-md:hidden">
        <PromotionStatus status={status} />
      </TableCell>
      <TableCell>
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={m.promotions_menu({ name })}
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
                {m.promotions_edit()}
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
                {isHidden ? m.promotions_show() : m.promotions_hide()}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}

function PromotionWork({
  work,
  products,
  onClose,
}: {
  work: Work
  products: PromotionProductOption[]
  onClose: () => void
}) {
  if (work === "new") {
    return <NewPromotionDialog products={products} onClose={onClose} />
  }
  const { action, promotion } = work
  if (action === "history") {
    return (
      <PromotionHistoryDialog
        promotion={promotion}
        products={products}
        onClose={onClose}
      />
    )
  }
  if (action === "hide") {
    return <HidePromotionDialog promotion={promotion} onClose={onClose} />
  }
  return (
    <EditPromotionDialog
      promotion={promotion}
      products={products}
      onClose={onClose}
    />
  )
}
