import {
  IconArmchair,
  IconDots,
  IconPlus,
  IconSearch,
} from "@tabler/icons-react"
import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { Link, useHydrated, useNavigate } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { money } from "@workspace/db/marks"
import { photoUrl } from "@workspace/db/photo-sizes"
import { priceSchema } from "@workspace/db/product"
import type { AdminProductRow, AdminProductStatus } from "@workspace/db/product"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Form } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import { Page } from "@workspace/ui/components/page"
import { Photo } from "@workspace/ui/components/photo"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableNote,
  TableRow,
} from "@workspace/ui/components/table"
import { toast } from "@workspace/ui/components/toast"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"
import { useState, useSyncExternalStore } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { useWork } from "@/components/use-work"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import {
  hideProductMutation,
  productCategoriesQuery,
  productsQuery,
  publishProductMutation,
  updateProductPricesMutation,
} from "../queries"
import type { ProductsSearch } from "../schemas"
import { ProductError } from "./product-error"
import { ProductHistoryDialog } from "./product-history-dialog"
import { ProductPriceDrawer } from "./product-price-drawer"
import { ProductStatus, SaleBadge } from "./product-status"

type Work =
  | { action: "prices"; row: AdminProductRow }
  | { action: "history"; row: AdminProductRow }
  | { action: "publish"; row: AdminProductRow }
  | { action: "hide"; row: AdminProductRow }

const statusLabels: Record<AdminProductStatus, () => string> = {
  all: m.products_all_statuses,
  published: m.products_status_published,
  draft: m.products_status_draft,
  hidden: m.products_status_hidden,
}

const COMPACT_QUERY = "(width < 64rem)"
const subscribeCompact = (onChange: () => void) => {
  const query = window.matchMedia(COMPACT_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
const useIsCompact = () =>
  useSyncExternalStore(
    subscribeCompact,
    () => window.matchMedia(COMPACT_QUERY).matches,
    () => false
  )

function InlinePriceCell({
  row,
  onOpenDrawer,
}: {
  row: AdminProductRow
  onOpenDrawer: () => void
}) {
  const hydrated = useHydrated()
  const isSinglePrice =
    row.minPrice !== null &&
    row.maxPrice !== null &&
    row.minPrice === row.maxPrice
  const [draft, setDraft] = useState(
    row.minPrice !== null ? String(row.minPrice) : ""
  )
  const [seenPrice, setSeenPrice] = useState(row.minPrice)
  const [invalid, setInvalid] = useState(false)
  const save = useMutation(updateProductPricesMutation)

  const hasUnsaved = draft !== String(seenPrice ?? "")
  if (row.minPrice !== seenPrice) {
    setSeenPrice(row.minPrice)
    if (!hasUnsaved && !save.isError) {
      setDraft(row.minPrice !== null ? String(row.minPrice) : "")
    }
  }

  if (row.minPrice === null) {
    return (
      <span className="text-muted-foreground">{m.products_no_price()}</span>
    )
  }

  if (!isSinglePrice) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="tabular-nums">
          {m.products_price_from({ price: money(row.minPrice) })}
        </span>
        <SaleBadge hasActiveSale={row.hasActiveSale} />
        <Button
          variant="secondary"
          size="sm"
          disabled={!hydrated}
          onClick={onOpenDrawer}
        >
          {m.products_open_prices()}
        </Button>
      </div>
    )
  }

  const submitPrice = () => {
    save.reset()
    setInvalid(false)
    const numeric = Number(draft.replaceAll(/\D/g, ""))
    const parsed = priceSchema.safeParse(numeric)
    if (!parsed.success) {
      setInvalid(true)
      return
    }
    if (parsed.data === row.minPrice) return
    save.mutate(
      {
        id: row.id,
        version: row.version,
        update: { mode: "all", price: parsed.data },
      },
      {
        onSuccess: () => {
          setSeenPrice(parsed.data)
          setDraft(String(parsed.data))
          toast.add({ type: "success", title: m.products_price_saved() })
        },
      }
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <Form
          className="flex flex-wrap items-center gap-1.5"
          onSubmit={(event) => {
            event.preventDefault()
            submitPrice()
          }}
        >
          <Input
            aria-label={`${m.products_price()} ${row.name}`}
            inputMode="numeric"
            value={draft}
            disabled={!hydrated || save.isPending}
            aria-invalid={invalid || undefined}
            className="w-28 min-w-28"
            onChange={(event) => {
              setInvalid(false)
              save.reset()
              setDraft(event.target.value)
            }}
          />
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            disabled={!hydrated || save.isPending}
          >
            {m.save()}
          </Button>
        </Form>
        <SaleBadge hasActiveSale={row.hasActiveSale} />
      </div>
      {invalid && (
        <span className="text-xs text-destructive">
          {m.products_price_invalid()}
        </span>
      )}
      {save.isError && <ProductError error={save.error} />}
    </div>
  )
}

export function ProductsPage({ filter }: { filter: ProductsSearch }) {
  const { data } = useSuspenseQuery(productsQuery(filter))
  const { data: categories } = useSuspenseQuery(productCategoriesQuery)
  const navigate = useNavigate()
  const hydrated = useHydrated()
  const isCompact = useIsCompact()
  const [searchInput, setSearchInput] = useState(filter.q)
  const [seenQ, setSeenQ] = useState(filter.q)
  const [workWindow, open] = useWork((work: Work, onClose) => (
    <ProductWork work={work} onClose={onClose} />
  ))

  if (filter.q !== seenQ) {
    setSeenQ(filter.q)
    setSearchInput(filter.q)
  }

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize))

  const goFilter = (patch: Partial<ProductsSearch>) => {
    void navigate({
      to: "/products",
      search: {
        ...filter,
        ...patch,
        page: patch.page ?? 1,
      },
    })
  }

  const currentCategoryLabel =
    categories.find((c) => c.slug === filter.category)?.name ??
    m.products_all_categories()

  return (
    <Page>
      <PageHeading title={m.products_heading()} lead={m.products_lead()}>
        <ButtonLink render={<Link to="/products/new" />}>
          <IconPlus aria-hidden="true" data-icon="inline-start" />
          {m.products_add()}
        </ButtonLink>
      </PageHeading>
      <Card>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <Form
                className="flex flex-1 items-center gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  goFilter({ q: searchInput.trim() })
                }}
              >
                <Input
                  aria-label={m.products_search()}
                  placeholder={m.products_search_example()}
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  className="flex-1"
                />
                <Button type="submit" variant="secondary" disabled={!hydrated}>
                  <IconSearch aria-hidden="true" data-icon="inline-start" />
                  {m.products_search()}
                </Button>
              </Form>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={filter.category || "__all__"}
                  disabled={!hydrated}
                  onValueChange={(value) =>
                    goFilter({
                      category: !value || value === "__all__" ? "" : value,
                    })
                  }
                >
                  <SelectTrigger
                    aria-label={m.products_category()}
                    className="w-44"
                  >
                    <SelectValue>{currentCategoryLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">
                      {m.products_all_categories()}
                    </SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.slug}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={filter.status}
                  disabled={!hydrated}
                  onValueChange={(value) => {
                    if (
                      value === "all" ||
                      value === "published" ||
                      value === "draft" ||
                      value === "hidden"
                    ) {
                      goFilter({ status: value })
                    }
                  }}
                >
                  <SelectTrigger
                    aria-label={m.products_filter_status()}
                    className="w-44"
                  >
                    <SelectValue>{statusLabels[filter.status]()}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {m.products_all_statuses()}
                    </SelectItem>
                    <SelectItem value="published">
                      {m.products_status_published()}
                    </SelectItem>
                    <SelectItem value="draft">
                      {m.products_status_draft()}
                    </SelectItem>
                    <SelectItem value="hidden">
                      {m.products_status_hidden()}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {data.items.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <IconArmchair aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>{m.products_empty()}</EmptyTitle>
                  <EmptyDescription>{m.products_empty_text()}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <Table aria-label={m.products_heading()}>
                <TableHeader>
                  <TableRow>
                    <TableHead>{m.products_name()}</TableHead>
                    <TableHead className="max-lg:hidden">
                      {m.products_category()}
                    </TableHead>
                    <TableHead className="max-md:hidden">
                      {m.products_status()}
                    </TableHead>
                    <TableHead className="max-lg:hidden">
                      {m.products_price()}
                    </TableHead>
                    <TableHead>
                      <VisuallyHidden>{m.products_edit()}</VisuallyHidden>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((row) => (
                    <TableRow key={row.id}>
                      <TableHead scope="row" wrap>
                        <div className="flex items-center gap-3">
                          <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-tone">
                            {row.mainPhoto ? (
                              <Photo
                                src={photoUrl(
                                  row.mainPhoto.id,
                                  Math.min(400, row.mainPhoto.width)
                                )}
                                width={row.mainPhoto.width}
                                height={row.mainPhoto.height}
                                alt={row.name}
                              />
                            ) : (
                              <div className="grid size-full place-items-center text-muted-foreground">
                                <IconArmchair
                                  aria-hidden="true"
                                  className="size-5"
                                />
                              </div>
                            )}
                          </div>
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <Link
                              to="/products/$id"
                              params={{ id: String(row.id) }}
                              className="font-semibold text-foreground hover:underline"
                            >
                              {row.name}
                            </Link>
                            <TableNote>
                              <span className="max-lg:hidden">{row.code}</span>
                              <span className="lg:hidden">
                                {[row.code, row.category.name].join(" · ")}
                              </span>
                            </TableNote>
                            <div className="md:hidden">
                              <ProductStatus
                                publishedAt={row.publishedAt}
                                hiddenAt={row.hiddenAt}
                              />
                            </div>
                            {isCompact && (
                              <div className="pt-2 lg:hidden">
                                <InlinePriceCell
                                  row={row}
                                  onOpenDrawer={() =>
                                    open({ action: "prices", row })
                                  }
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </TableHead>
                      <TableCell className="max-lg:hidden">
                        {row.category.name}
                      </TableCell>
                      <TableCell className="max-md:hidden">
                        <ProductStatus
                          publishedAt={row.publishedAt}
                          hiddenAt={row.hiddenAt}
                        />
                      </TableCell>
                      <TableCell className="max-lg:hidden">
                        {!isCompact && (
                          <InlinePriceCell
                            row={row}
                            onOpenDrawer={() => open({ action: "prices", row })}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={m.products_menu({
                                    name: row.name,
                                  })}
                                  disabled={!hydrated}
                                />
                              }
                            >
                              <IconDots aria-hidden="true" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              className="min-w-48"
                            >
                              <DropdownMenuItem
                                render={
                                  <Link
                                    to="/products/$id"
                                    params={{ id: String(row.id) }}
                                  />
                                }
                              >
                                {m.products_edit()}
                              </DropdownMenuItem>
                              {row.publishedAt !== null &&
                                row.hiddenAt === null && (
                                  <DropdownMenuLinkItem
                                    href={`/san-pham/${row.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    {m.products_view_web()}
                                  </DropdownMenuLinkItem>
                                )}
                              {row.publishedAt === null &&
                                row.hiddenAt === null && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      open({ action: "publish", row })
                                    }
                                  >
                                    {m.products_publish()}
                                  </DropdownMenuItem>
                                )}
                              <DropdownMenuItem
                                onClick={() => open({ action: "hide", row })}
                              >
                                {row.hiddenAt !== null
                                  ? m.products_show()
                                  : m.products_hide()}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => open({ action: "history", row })}
                              >
                                {m.history()}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
              <span>
                {m.products_page_summary({
                  page: data.page,
                  pages: totalPages,
                  total: data.total,
                })}
              </span>
              <div className="flex items-center gap-2">
                {data.page > 1 && (
                  <ButtonLink
                    variant="secondary"
                    size="sm"
                    render={
                      <Link
                        to="/products"
                        search={{
                          ...filter,
                          page: Math.min(data.page - 1, totalPages),
                        }}
                      />
                    }
                  >
                    {m.products_page_prev()}
                  </ButtonLink>
                )}
                {data.page < totalPages && (
                  <ButtonLink
                    variant="secondary"
                    size="sm"
                    render={
                      <Link
                        to="/products"
                        search={{ ...filter, page: data.page + 1 }}
                      />
                    }
                  >
                    {m.products_page_next()}
                  </ButtonLink>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      {workWindow}
    </Page>
  )
}

function ProductWork({ work, onClose }: { work: Work; onClose: () => void }) {
  const publish = useMutation(publishProductMutation)
  const hide = useMutation(hideProductMutation)

  if (work.action === "prices") {
    return (
      <ProductPriceDrawer
        id={work.row.id}
        name={work.row.name}
        onClose={onClose}
      />
    )
  }

  if (work.action === "history") {
    return (
      <ProductHistoryDialog
        id={work.row.id}
        name={work.row.name}
        isHidden={work.row.hiddenAt !== null}
        onClose={onClose}
      />
    )
  }

  if (work.action === "publish") {
    return (
      <ConfirmDialog
        title={m.products_publish_title()}
        text={m.products_publish_text({ name: work.row.name })}
        action={m.products_publish()}
        isBusy={publish.isPending}
        failure={publish.error}
        error={publish.isError && <ProductError error={publish.error} />}
        onConfirm={() => {
          publish.mutate(
            { id: work.row.id, version: work.row.version },
            {
              onSuccess: () => {
                finish(m.products_published_done(), onClose)
              },
            }
          )
        }}
        onClose={onClose}
      />
    )
  }

  const isHidden = work.row.hiddenAt !== null
  return (
    <ConfirmDialog
      title={isHidden ? m.products_show_title() : m.products_hide_title()}
      text={
        isHidden
          ? m.products_show_text({ name: work.row.name })
          : m.products_hide_text({ name: work.row.name })
      }
      action={isHidden ? m.products_show() : m.products_hide()}
      isBusy={hide.isPending}
      failure={hide.error}
      error={hide.isError && <ProductError error={hide.error} />}
      onConfirm={() => {
        hide.mutate(
          {
            id: work.row.id,
            version: work.row.version,
            isHidden: !isHidden,
          },
          {
            onSuccess: () => {
              finish(
                isHidden ? m.products_shown_done() : m.products_hidden_done(),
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
