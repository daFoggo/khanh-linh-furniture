import { useMutation, useQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import type {
  AdminProductDetail,
  AdminProductVariantRow,
} from "@workspace/db/product"
import { updateProductPricesSchema } from "@workspace/db/product"
import { Button } from "@workspace/ui/components/button"
import {
  FieldError,
  FieldLabel,
  FieldSet,
} from "@workspace/ui/components/field"
import { Form } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import { useState } from "react"

import { isStale, NewerVersion, StaleNotice } from "@/components/stale-notice"
import {
  WorkDrawer,
  WorkDrawerBody,
  WorkDrawerFooter,
} from "@/components/work-drawer"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import { productDetailQuery, updateProductPricesMutation } from "../queries"
import { ProductError } from "./product-error"
import { SaleBadge } from "./product-status"
import { ProductSummary } from "./product-summary"

type StockState = AdminProductVariantRow["stock"]["state"]

type EditableVariant = {
  id: number
  label: string
  price: string
  stockState: StockState
  minDays: string
  maxDays: string
}

type RowError = {
  price?: boolean
  leadDays?: boolean
}

const toEditable = (rows: AdminProductVariantRow[]): EditableVariant[] =>
  rows.map((v) => ({
    id: v.id,
    label: [v.colour, v.size].filter(Boolean).join(" · "),
    price: String(v.price),
    stockState: v.stock.state,
    minDays: v.stock.state === "made-to-order" ? String(v.stock.minDays) : "7",
    maxDays: v.stock.state === "made-to-order" ? String(v.stock.maxDays) : "14",
  }))

const stockLabels: Record<StockState, () => string> = {
  "in-stock": m.products_stock_in_stock,
  "made-to-order": m.products_stock_made_to_order,
  "sold-out": m.products_stock_sold_out,
}

const parseStrictInt = (raw: string): number => {
  const cleaned = raw.trim()
  if (!/^\d+$/.test(cleaned)) return Number.NaN
  return Number(cleaned)
}

const parseDigitsInt = (raw: string): number => {
  const cleaned = raw.replaceAll(/\D/g, "")
  if (!cleaned) return Number.NaN
  return Number(cleaned)
}

function PricesForm({
  detail,
  onReload,
  onClose,
}: {
  detail: AdminProductDetail
  onReload: () => Promise<AdminProductDetail | undefined>
  onClose: () => void
}) {
  const hydrated = useHydrated()
  const [loaded] = useState(detail)
  const [initialSignature] = useState(() =>
    JSON.stringify(toEditable(detail.variantRows))
  )
  const [rows, setRows] = useState(() => toEditable(detail.variantRows))
  const [seen, setSeen] = useState(detail)
  const [isUnread, setIsUnread] = useState(false)
  const [rowErrors, setRowErrors] = useState<Record<number, RowError>>({})
  const save = useMutation(updateProductPricesMutation)

  const isDirty = JSON.stringify(rows) !== initialSignature
  const isLocked = !hydrated || save.isPending

  const updateRow = (id: number, patch: Partial<EditableVariant>) => {
    setRowErrors((current) => {
      if (!current[id]) return current
      const next = { ...current }
      delete next[id]
      return next
    })
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, ...patch } : row))
    )
  }

  const showNewer = async () => {
    const newer = (await onReload()) ?? seen
    setIsUnread(newer.version === seen.version)
    if (newer.version === seen.version) return
    save.reset()
    setSeen(newer)
  }

  const handleSubmit = () => {
    save.reset()
    setRowErrors({})
    const parsed = updateProductPricesSchema.safeParse({
      mode: "variants",
      variants: rows.map((row) => ({
        id: row.id,
        price: parseDigitsInt(row.price),
        stock:
          row.stockState === "made-to-order"
            ? {
                state: "made-to-order",
                minDays: parseStrictInt(row.minDays),
                maxDays: parseStrictInt(row.maxDays),
              }
            : { state: row.stockState },
      })),
    })
    if (!parsed.success) {
      const nextErrors: Record<number, RowError> = {}
      for (const issue of parsed.error.issues) {
        const idx = typeof issue.path[1] === "number" ? issue.path[1] : -1
        const target = rows[idx]
        if (!target) continue
        const entry = nextErrors[target.id] ?? {}
        if (issue.path[2] === "stock") {
          entry.leadDays = true
        } else {
          entry.price = true
        }
        nextErrors[target.id] = entry
      }
      setRowErrors(nextErrors)
      return
    }
    save.mutate(
      { id: loaded.id, version: seen.version, update: parsed.data },
      {
        onSuccess: () => {
          finish(m.products_price_saved(), onClose)
        },
      }
    )
  }

  return (
    <WorkDrawer
      title={m.products_prices_title({ name: loaded.product.name })}
      size="lg"
      isBusy={save.isPending}
      isDirty={isDirty}
      failure={save.error}
      onClose={onClose}
    >
      <Form
        onSubmit={(event) => {
          event.preventDefault()
          handleSubmit()
        }}
      >
        <WorkDrawerBody>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{m.products_price_base_hint()}</span>
            <SaleBadge hasActiveSale={seen.hasActiveSale} />
          </div>
          {seen.version !== loaded.version && (
            <NewerVersion key={seen.version}>
              <ProductSummary
                product={seen.product}
                photoMeta={seen.photoMeta}
              />
            </NewerVersion>
          )}
          <div className="flex flex-col gap-6">
            {rows.map((row) => {
              const err = rowErrors[row.id]
              return (
                <FieldSet
                  key={row.id}
                  aria-labelledby={`variant-${row.id}`}
                  className="min-w-0 gap-2"
                >
                  <span
                    id={`variant-${row.id}`}
                    className="font-semibold text-foreground"
                  >
                    {row.label}
                  </span>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <FieldLabel htmlFor={`price-${row.id}`}>
                        {m.products_price()}
                      </FieldLabel>
                      <Input
                        id={`price-${row.id}`}
                        inputMode="numeric"
                        value={row.price}
                        disabled={save.isPending}
                        aria-invalid={err?.price || undefined}
                        onChange={(event) =>
                          updateRow(row.id, { price: event.target.value })
                        }
                      />
                      {err?.price && (
                        <FieldError>{m.products_price_invalid()}</FieldError>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel htmlFor={`stock-${row.id}`}>
                        {m.products_stock()}
                      </FieldLabel>
                      <Select
                        value={row.stockState}
                        disabled={isLocked}
                        onValueChange={(value) => {
                          if (
                            value === "in-stock" ||
                            value === "made-to-order" ||
                            value === "sold-out"
                          ) {
                            updateRow(row.id, { stockState: value })
                          }
                        }}
                      >
                        <SelectTrigger
                          id={`stock-${row.id}`}
                          className="w-full"
                        >
                          <SelectValue>
                            {stockLabels[row.stockState]()}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="in-stock">
                            {m.products_stock_in_stock()}
                          </SelectItem>
                          <SelectItem value="made-to-order">
                            {m.products_stock_made_to_order()}
                          </SelectItem>
                          <SelectItem value="sold-out">
                            {m.products_stock_sold_out()}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {row.stockState === "made-to-order" && (
                    <div className="flex flex-col gap-1">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                          <FieldLabel htmlFor={`min-${row.id}`}>
                            {m.products_lead_days_min()}
                          </FieldLabel>
                          <Input
                            id={`min-${row.id}`}
                            inputMode="numeric"
                            value={row.minDays}
                            disabled={save.isPending}
                            aria-invalid={err?.leadDays || undefined}
                            onChange={(event) =>
                              updateRow(row.id, { minDays: event.target.value })
                            }
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <FieldLabel htmlFor={`max-${row.id}`}>
                            {m.products_lead_days_max()}
                          </FieldLabel>
                          <Input
                            id={`max-${row.id}`}
                            inputMode="numeric"
                            value={row.maxDays}
                            disabled={save.isPending}
                            aria-invalid={err?.leadDays || undefined}
                            onChange={(event) =>
                              updateRow(row.id, { maxDays: event.target.value })
                            }
                          />
                        </div>
                      </div>
                      {err?.leadDays && (
                        <FieldError>
                          {m.products_lead_days_invalid()}
                        </FieldError>
                      )}
                    </div>
                  )}
                </FieldSet>
              )
            })}
          </div>
          {save.isError &&
            (isStale(save.error) ? (
              <StaleNotice
                isUnread={isUnread}
                onShow={() => {
                  void showNewer()
                }}
              />
            ) : (
              <ProductError error={save.error} />
            ))}
        </WorkDrawerBody>
        <WorkDrawerFooter isBusy={save.isPending}>
          <Button type="submit" disabled={isLocked}>
            {m.products_price_save()}
          </Button>
        </WorkDrawerFooter>
      </Form>
    </WorkDrawer>
  )
}

export function ProductPriceDrawer({
  id,
  name,
  onClose,
}: {
  id: number
  name: string
  onClose: () => void
}) {
  const query = useQuery(productDetailQuery(id))

  if (query.data) {
    return (
      <PricesForm
        detail={query.data}
        onReload={async () => (await query.refetch()).data}
        onClose={onClose}
      />
    )
  }

  return (
    <WorkDrawer
      title={m.products_prices_title({ name })}
      size="lg"
      isBusy={false}
      failure={query.error}
      onClose={onClose}
    >
      <WorkDrawerBody>
        {query.isError ? (
          <ProductError error={query.error} />
        ) : (
          <SkeletonText label={m.loading()} />
        )}
      </WorkDrawerBody>
    </WorkDrawer>
  )
}
