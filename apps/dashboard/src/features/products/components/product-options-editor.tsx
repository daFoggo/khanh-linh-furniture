import {
  IconArrowDown,
  IconArrowUp,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { hues } from "@workspace/db/shop"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Swatch } from "@workspace/ui/components/swatch"
import { useState } from "react"

import { m } from "@/paraglide/messages"
import {
  addColourToDraft,
  addSizeToDraft,
  isDraftUniform,
  removeColourFromDraft,
  removeSizeFromDraft,
  syncSimpleDraftVariants,
  variantDraftKey,
} from "../draft"
import type {
  DraftColour,
  DraftSize,
  DraftVariant,
  ProductDraft,
  ProductFieldErrors,
  StockState,
} from "../draft"
import { hueLabels } from "../hues"
import { draftErrorText } from "./product-error"

const stockLabels: Record<StockState, () => string> = {
  "in-stock": m.products_stock_in_stock,
  "made-to-order": m.products_stock_made_to_order,
  "sold-out": m.products_stock_sold_out,
}

const moveItem = <T,>(items: T[], index: number, delta: -1 | 1): T[] => {
  const next = index + delta
  const target = items[next]
  const current = items[index]
  if (target === undefined || current === undefined) return items
  const copy = [...items]
  copy[index] = target
  copy[next] = current
  return copy
}

type StockDraft = Pick<DraftVariant, "stockState" | "minDays" | "maxDays">

function StockInputs({
  idPrefix,
  stock,
  disabled,
  selectDisabled,
  onChange,
}: {
  idPrefix: string
  stock: StockDraft
  disabled: boolean
  selectDisabled: boolean
  onChange: (next: StockDraft) => void
}) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex min-w-36 flex-1 flex-col gap-1">
        <FieldLabel htmlFor={`${idPrefix}-stock`}>
          {m.products_stock()}
        </FieldLabel>
        <Select
          value={stock.stockState}
          disabled={selectDisabled}
          onValueChange={(value) => {
            if (value === "in-stock" || value === "sold-out") {
              onChange({ ...stock, stockState: value })
            } else if (value === "made-to-order") {
              onChange({
                stockState: "made-to-order",
                minDays: stock.minDays || "7",
                maxDays: stock.maxDays || "14",
              })
            }
          }}
        >
          <SelectTrigger id={`${idPrefix}-stock`} className="w-full">
            <SelectValue>{stockLabels[stock.stockState]()}</SelectValue>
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
      {stock.stockState === "made-to-order" && (
        <>
          <div className="flex w-24 flex-col gap-1">
            <FieldLabel htmlFor={`${idPrefix}-min`}>
              {m.products_lead_days_min()}
            </FieldLabel>
            <Input
              id={`${idPrefix}-min`}
              inputMode="numeric"
              value={stock.minDays}
              disabled={disabled}
              onChange={(event) =>
                onChange({ ...stock, minDays: event.target.value })
              }
            />
          </div>
          <div className="flex w-24 flex-col gap-1">
            <FieldLabel htmlFor={`${idPrefix}-max`}>
              {m.products_lead_days_max()}
            </FieldLabel>
            <Input
              id={`${idPrefix}-max`}
              inputMode="numeric"
              value={stock.maxDays}
              disabled={disabled}
              onChange={(event) =>
                onChange({ ...stock, maxDays: event.target.value })
              }
            />
          </div>
        </>
      )}
    </div>
  )
}

const NO_FIELD_ERRORS: ProductFieldErrors = {}

export function ProductOptionsEditor({
  draft,
  disabled = false,
  fieldErrors = NO_FIELD_ERRORS,
  onChange,
}: {
  draft: ProductDraft
  disabled?: boolean
  fieldErrors?: ProductFieldErrors
  onChange: (updater: (current: ProductDraft) => ProductDraft) => void
}) {
  const hydrated = useHydrated()
  const [matrixOpen, setMatrixOpen] = useState(
    () => draft.sizes.length > 1 || !isDraftUniform(draft)
  )
  const useMatrix = matrixOpen || draft.sizes.length > 1
  const isLocked = !hydrated || disabled

  const firstVariant: DraftVariant = draft.variants[0] ?? {
    colourKey: draft.colours[0]?.key ?? null,
    sizeKey: draft.sizes[0]?.key ?? "",
    price: "1000000",
    stockState: "in-stock",
    minDays: "7",
    maxDays: "14",
  }

  const updateColour = (key: string, patch: Partial<DraftColour>) => {
    onChange((current) => ({
      ...current,
      colours: current.colours.map((c) =>
        c.key === key ? { ...c, ...patch } : c
      ),
    }))
  }

  const updateSize = (key: string, patch: Partial<DraftSize>) => {
    onChange((current) => ({
      ...current,
      sizes: current.sizes.map((s) => (s.key === key ? { ...s, ...patch } : s)),
    }))
  }

  const variantMap = new Map(
    draft.variants.map((v) => [variantDraftKey(v.colourKey, v.sizeKey), v])
  )
  const colourOptions: { key: string | null; label: string | null }[] =
    draft.colours.length > 0
      ? draft.colours.map((c) => ({ key: c.key, label: c.name }))
      : [{ key: null, label: null }]

  const toggleVariant = (
    colourKey: string | null,
    sizeKey: string,
    enabled: boolean
  ) => {
    const key = variantDraftKey(colourKey, sizeKey)
    onChange((current) => {
      const exists = current.variants.some(
        (v) => variantDraftKey(v.colourKey, v.sizeKey) === key
      )
      if (enabled) {
        if (exists) return current
        const fallback = current.variants[0] ?? firstVariant
        return {
          ...current,
          variants: [
            ...current.variants,
            {
              colourKey,
              sizeKey,
              price: fallback.price,
              stockState: fallback.stockState,
              minDays: fallback.minDays,
              maxDays: fallback.maxDays,
            },
          ],
        }
      }
      if (current.variants.length <= 1) return current
      return {
        ...current,
        variants: current.variants.filter(
          (v) => variantDraftKey(v.colourKey, v.sizeKey) !== key
        ),
      }
    })
  }

  const updateVariant = (
    colourKey: string | null,
    sizeKey: string,
    patch: Partial<DraftVariant>
  ) => {
    const key = variantDraftKey(colourKey, sizeKey)
    onChange((current) => ({
      ...current,
      variants: current.variants.map((v) =>
        variantDraftKey(v.colourKey, v.sizeKey) === key ? { ...v, ...patch } : v
      ),
    }))
  }

  const coloursError = draftErrorText(fieldErrors.colours)
  const sizesError = draftErrorText(fieldErrors.sizes)
  const variantsError = draftErrorText(fieldErrors.variants)

  return (
    <div className="flex flex-col gap-8">
      <FieldSet data-invalid={Boolean(coloursError) || undefined}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLegend>{m.products_colours()}</FieldLegend>
          <Button
            variant="secondary"
            size="sm"
            disabled={isLocked || draft.colours.length >= 20}
            onClick={() =>
              onChange((current) => addColourToDraft(current, useMatrix))
            }
          >
            <IconPlus aria-hidden="true" data-icon="inline-start" />
            {m.products_add_colour()}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          {m.products_colours_hint()}
        </p>
        {coloursError && <FieldError>{coloursError}</FieldError>}
        {draft.colours.length > 0 && (
          <div className="flex flex-col gap-4">
            {draft.colours.map((colour, index) => (
              <FieldSet
                key={colour.key}
                aria-label={m.products_colour_at({ place: index + 1 })}
                className="min-w-0 flex-row flex-wrap items-end gap-2"
              >
                <div className="flex min-w-36 flex-1 flex-col gap-1">
                  <FieldLabel htmlFor={`colour-name-${index}`}>
                    {m.products_colour_name()}
                  </FieldLabel>
                  <Input
                    id={`colour-name-${index}`}
                    value={colour.name}
                    disabled={disabled}
                    placeholder={m.products_colour_name_example()}
                    onChange={(event) =>
                      updateColour(colour.key, { name: event.target.value })
                    }
                  />
                </div>
                <div className="flex w-36 flex-col gap-1">
                  <FieldLabel htmlFor={`colour-hex-${index}`}>
                    {m.products_colour_hex()}
                  </FieldLabel>
                  <div className="flex items-center gap-2">
                    <Swatch color={colour.hex} />
                    <Input
                      id={`colour-hex-${index}`}
                      value={colour.hex}
                      disabled={disabled}
                      placeholder={m.products_colour_hex_example()}
                      onChange={(event) =>
                        updateColour(colour.key, {
                          hex: event.target.value.toLowerCase(),
                        })
                      }
                    />
                  </div>
                </div>
                <div className="flex w-44 flex-col gap-1">
                  <FieldLabel htmlFor={`colour-hue-${index}`}>
                    {m.products_colour_hue()}
                  </FieldLabel>
                  <Select
                    value={colour.hue ?? "__none__"}
                    disabled={isLocked}
                    onValueChange={(value) => {
                      const picked = hues.find((h) => h === value)
                      updateColour(colour.key, { hue: picked ?? null })
                    }}
                  >
                    <SelectTrigger
                      id={`colour-hue-${index}`}
                      className="w-full"
                    >
                      <SelectValue>
                        {colour.hue
                          ? hueLabels[colour.hue]()
                          : m.products_colour_hue_none()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">
                        {m.products_colour_hue_none()}
                      </SelectItem>
                      {hues.map((hue) => (
                        <SelectItem key={hue} value={hue}>
                          {hueLabels[hue]()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={m.products_up()}
                    disabled={isLocked || index === 0}
                    onClick={() =>
                      onChange((current) => ({
                        ...current,
                        colours: moveItem(current.colours, index, -1),
                      }))
                    }
                  >
                    <IconArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={m.products_down()}
                    disabled={isLocked || index === draft.colours.length - 1}
                    onClick={() =>
                      onChange((current) => ({
                        ...current,
                        colours: moveItem(current.colours, index, 1),
                      }))
                    }
                  >
                    <IconArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={m.products_delete_row()}
                    disabled={isLocked}
                    onClick={() =>
                      onChange((current) =>
                        removeColourFromDraft(current, colour.key)
                      )
                    }
                  >
                    <IconTrash aria-hidden="true" />
                  </Button>
                </div>
              </FieldSet>
            ))}
          </div>
        )}
      </FieldSet>

      <FieldSet data-invalid={Boolean(sizesError) || undefined}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLegend>{m.products_sizes()}</FieldLegend>
          <Button
            variant="secondary"
            size="sm"
            disabled={isLocked || draft.sizes.length >= 20}
            onClick={() => {
              setMatrixOpen(true)
              onChange((current) => addSizeToDraft(current))
            }}
          >
            <IconPlus aria-hidden="true" data-icon="inline-start" />
            {m.products_add_size()}
          </Button>
        </div>
        {sizesError && <FieldError>{sizesError}</FieldError>}
        <div className="flex flex-col gap-4">
          {draft.sizes.map((size, index) => (
            <FieldSet
              key={size.key}
              aria-label={m.products_size_at({ place: index + 1 })}
              className="min-w-0 flex-row flex-wrap items-end gap-2"
            >
              <div className="flex min-w-36 flex-1 flex-col gap-1">
                <FieldLabel htmlFor={`size-name-${index}`}>
                  {m.products_size_name()}
                </FieldLabel>
                <Input
                  id={`size-name-${index}`}
                  value={size.name}
                  disabled={disabled}
                  placeholder={m.products_size_name_example()}
                  onChange={(event) =>
                    updateSize(size.key, { name: event.target.value })
                  }
                />
              </div>
              <div className="flex w-24 flex-col gap-1">
                <FieldLabel htmlFor={`size-w-${index}`}>
                  {m.products_size_width()}
                </FieldLabel>
                <Input
                  id={`size-w-${index}`}
                  inputMode="numeric"
                  value={size.width}
                  disabled={disabled}
                  onChange={(event) =>
                    updateSize(size.key, { width: event.target.value })
                  }
                />
              </div>
              <div className="flex w-24 flex-col gap-1">
                <FieldLabel htmlFor={`size-d-${index}`}>
                  {m.products_size_depth()}
                </FieldLabel>
                <Input
                  id={`size-d-${index}`}
                  inputMode="numeric"
                  value={size.depth}
                  disabled={disabled}
                  onChange={(event) =>
                    updateSize(size.key, { depth: event.target.value })
                  }
                />
              </div>
              <div className="flex w-24 flex-col gap-1">
                <FieldLabel htmlFor={`size-h-${index}`}>
                  {m.products_size_height()}
                </FieldLabel>
                <Input
                  id={`size-h-${index}`}
                  inputMode="numeric"
                  value={size.height}
                  disabled={disabled}
                  onChange={(event) =>
                    updateSize(size.key, { height: event.target.value })
                  }
                />
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={m.products_up()}
                  disabled={isLocked || index === 0}
                  onClick={() =>
                    onChange((current) => ({
                      ...current,
                      sizes: moveItem(current.sizes, index, -1),
                    }))
                  }
                >
                  <IconArrowUp aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={m.products_down()}
                  disabled={isLocked || index === draft.sizes.length - 1}
                  onClick={() =>
                    onChange((current) => ({
                      ...current,
                      sizes: moveItem(current.sizes, index, 1),
                    }))
                  }
                >
                  <IconArrowDown aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={m.products_delete_row()}
                  disabled={isLocked || draft.sizes.length <= 1}
                  onClick={() =>
                    onChange((current) =>
                      removeSizeFromDraft(current, size.key)
                    )
                  }
                >
                  <IconTrash aria-hidden="true" />
                </Button>
              </div>
            </FieldSet>
          ))}
        </div>
      </FieldSet>

      <FieldSet data-invalid={Boolean(variantsError) || undefined}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLegend>{m.products_matrix_title()}</FieldLegend>
          {draft.sizes.length === 1 && (
            <Button
              variant="secondary"
              size="sm"
              disabled={isLocked}
              onClick={() => {
                if (useMatrix) {
                  setMatrixOpen(false)
                  onChange((current) => {
                    const base = current.variants[0] ?? firstVariant
                    return {
                      ...current,
                      variants: syncSimpleDraftVariants(
                        current.colours,
                        current.sizes,
                        base.price,
                        {
                          stockState: base.stockState,
                          minDays: base.minDays,
                          maxDays: base.maxDays,
                        }
                      ),
                    }
                  })
                } else {
                  setMatrixOpen(true)
                }
              }}
            >
              {useMatrix ? m.products_matrix_close() : m.products_matrix_open()}
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {m.products_price_base_hint()}
        </p>
        {variantsError && <FieldError>{variantsError}</FieldError>}

        {!useMatrix ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor="simple-price">
                {m.products_price()}
              </FieldLabel>
              <Input
                id="simple-price"
                inputMode="numeric"
                value={firstVariant.price}
                disabled={disabled}
                aria-invalid={
                  fieldErrors.variants === "price_invalid" || undefined
                }
                onChange={(event) => {
                  const price = event.target.value
                  onChange((current) => {
                    const base = current.variants[0] ?? firstVariant
                    return {
                      ...current,
                      variants: syncSimpleDraftVariants(
                        current.colours,
                        current.sizes,
                        price,
                        {
                          stockState: base.stockState,
                          minDays: base.minDays,
                          maxDays: base.maxDays,
                        }
                      ),
                    }
                  })
                }}
              />
            </div>
            <StockInputs
              idPrefix="simple"
              stock={firstVariant}
              disabled={disabled}
              selectDisabled={isLocked}
              onChange={(stock) =>
                onChange((current) => {
                  const base = current.variants[0] ?? firstVariant
                  return {
                    ...current,
                    variants: syncSimpleDraftVariants(
                      current.colours,
                      current.sizes,
                      base.price,
                      stock
                    ),
                  }
                })
              }
            />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {draft.sizes.map((size, sizeIndex) =>
              colourOptions.map((colour, colourIndex) => {
                const key = variantDraftKey(colour.key, size.key)
                const active = variantMap.get(key)
                const safeId = `v-${sizeIndex}-${colourIndex}`
                return (
                  <FieldSet
                    key={key}
                    aria-labelledby={`${safeId}-name`}
                    className="min-w-0 gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`${safeId}-on`}
                        checked={active !== undefined}
                        disabled={
                          isLocked ||
                          (active !== undefined && draft.variants.length <= 1)
                        }
                        onCheckedChange={(checked) =>
                          toggleVariant(colour.key, size.key, checked)
                        }
                      />
                      <FieldLabel
                        id={`${safeId}-name`}
                        htmlFor={`${safeId}-on`}
                      >
                        {[colour.label, size.name].filter(Boolean).join(" · ")}
                      </FieldLabel>
                    </div>
                    {active && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1">
                          <FieldLabel htmlFor={`${safeId}-price`}>
                            {m.products_price()}
                          </FieldLabel>
                          <Input
                            id={`${safeId}-price`}
                            inputMode="numeric"
                            value={active.price}
                            disabled={disabled}
                            onChange={(event) =>
                              updateVariant(colour.key, size.key, {
                                price: event.target.value,
                              })
                            }
                          />
                        </div>
                        <StockInputs
                          idPrefix={safeId}
                          stock={active}
                          disabled={disabled}
                          selectDisabled={isLocked}
                          onChange={(stock) =>
                            updateVariant(colour.key, size.key, stock)
                          }
                        />
                      </div>
                    )}
                  </FieldSet>
                )
              })
            )}
          </div>
        )}
      </FieldSet>
    </div>
  )
}
