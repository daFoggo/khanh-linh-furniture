import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { ApiError } from "@workspace/core/errors/api-error"
import { promotionSchema } from "@workspace/db/content"
import type { Promotion } from "@workspace/db/content"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Form } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import { useId, useMemo, useState } from "react"
import type { ReactNode, SubmitEvent } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { isStale, NewerVersion, StaleNotice } from "@/components/stale-notice"
import {
  WorkDrawer,
  WorkDrawerBody,
  WorkDrawerFooter,
} from "@/components/work-drawer"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import {
  createPromotionMutation,
  hidePromotionMutation,
  promotionsQuery,
  updatePromotionMutation,
} from "../queries"
import type { PromotionProductOption, SavedPromotion } from "../schemas"
import { PromotionError } from "./promotion-error"
import { PromotionStatus } from "./promotion-status"
import { PromotionSummary } from "./promotion-summary"

type Props = {
  promotion: SavedPromotion
  products: PromotionProductOption[]
  onClose: () => void
}

const fold = (text: string) =>
  text
    .toLowerCase()
    .replaceAll("đ", "d")
    .normalize("NFD")
    .replaceAll(/\p{Mark}/gu, "")

const todayVietnam = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(
    new Date()
  )

type FieldErrors = Partial<
  Record<"name" | "percent" | "startsOn" | "endsOn" | "productIds", string>
>

function PromotionForm({
  title,
  action,
  initial,
  products,
  isBusy,
  newer,
  failure,
  error,
  onStart,
  onSave,
  onClose,
}: {
  title: string
  action: string
  initial: Promotion
  products: PromotionProductOption[]
  isBusy: boolean
  newer?: ReactNode
  failure: unknown
  error: ReactNode
  onStart: () => void
  onSave: (values: Promotion) => void
  onClose: () => void
}) {
  const nameId = useId()
  const percentId = useId()
  const startsId = useId()
  const endsId = useId()
  const searchId = useId()

  const [name, setName] = useState(initial.name)
  const [percent, setPercent] = useState(String(initial.percent))
  const [startsOn, setStartsOn] = useState(initial.startsOn)
  const [endsOn, setEndsOn] = useState(initial.endsOn)
  const [selected, setSelected] = useState<number[]>(initial.productIds)
  const [search, setSearch] = useState("")
  const [errors, setErrors] = useState<FieldErrors>({})

  const isDirty =
    name !== initial.name ||
    percent !== String(initial.percent) ||
    startsOn !== initial.startsOn ||
    endsOn !== initial.endsOn ||
    selected.length !== initial.productIds.length ||
    selected.some((id, index) => id !== initial.productIds[index])

  const selectedSet = useMemo(() => new Set(selected), [selected])
  const filtered = useMemo(() => {
    const query = fold(search.trim())
    if (!query) return products
    return products.filter(
      (item) =>
        fold(item.name).includes(query) ||
        fold(item.code).includes(query) ||
        fold(item.categoryName).includes(query)
    )
  }, [products, search])

  const toggleProduct = (productId: number, checked: boolean) => {
    setSelected((current) => {
      if (checked) {
        return current.includes(productId) ? current : [...current, productId]
      }
      return current.filter((id) => id !== productId)
    })
  }

  const selectFiltered = () => {
    setSelected((current) => {
      const next = new Set(current)
      for (const item of filtered) next.add(item.id)
      return [...next]
    })
  }

  const clearFiltered = () => {
    const hiddenIds = new Set(filtered.map((item) => item.id))
    setSelected((current) => current.filter((id) => !hiddenIds.has(id)))
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    onStart()
    const parsedPercent = Number(percent.trim())
    const result = promotionSchema.safeParse({
      name: name.trim(),
      percent: Number.isInteger(parsedPercent) ? parsedPercent : 0,
      startsOn,
      endsOn,
      productIds: selected,
    })
    if (!result.success) {
      const nextErrors: FieldErrors = {}
      for (const issue of result.error.issues) {
        const key = issue.path[0]
        if (key === "name" && !nextErrors.name) {
          nextErrors.name = m.form_required()
        } else if (key === "percent" && !nextErrors.percent) {
          nextErrors.percent = m.promotions_percent_hint()
        } else if (key === "startsOn" && !nextErrors.startsOn) {
          nextErrors.startsOn = m.form_invalid()
        } else if (key === "endsOn" && !nextErrors.endsOn) {
          nextErrors.endsOn =
            issue.code === "custom" &&
            issue.params?.code === "days-out-of-order"
              ? m.form_days_out_of_order()
              : m.form_invalid()
        } else if (key === "productIds" && !nextErrors.productIds) {
          nextErrors.productIds = m.form_invalid()
        }
      }
      setErrors(nextErrors)
      return
    }
    setErrors({})
    onSave(result.data)
  }

  return (
    <WorkDrawer
      title={title}
      size="lg"
      isBusy={isBusy}
      isDirty={isDirty}
      failure={failure}
      onClose={onClose}
    >
      <Form
        onSubmit={handleSubmit}
        noValidate
        className="flex min-h-0 flex-1 flex-col"
      >
        <WorkDrawerBody>
          <FieldGroup>
            {newer}
            <Field data-invalid={Boolean(errors.name) || undefined}>
              <FieldLabel htmlFor={nameId}>{m.promotions_name()}</FieldLabel>
              <Input
                id={nameId}
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                }}
                placeholder={m.promotions_name_example()}
                autoComplete="off"
                aria-invalid={Boolean(errors.name) || undefined}
              />
              {errors.name && <FieldError>{errors.name}</FieldError>}
            </Field>
            <Field data-invalid={Boolean(errors.percent) || undefined}>
              <FieldLabel htmlFor={percentId}>
                {m.promotions_percent()}
              </FieldLabel>
              <Input
                id={percentId}
                type="number"
                min={1}
                max={90}
                step={1}
                inputMode="numeric"
                value={percent}
                onChange={(event) => {
                  setPercent(event.target.value)
                }}
                aria-invalid={Boolean(errors.percent) || undefined}
              />
              <FieldDescription>{m.promotions_percent_hint()}</FieldDescription>
              {errors.percent && <FieldError>{errors.percent}</FieldError>}
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.startsOn) || undefined}>
                <FieldLabel htmlFor={startsId}>
                  {m.promotions_starts_on()}
                </FieldLabel>
                <Input
                  id={startsId}
                  type="date"
                  value={startsOn}
                  onChange={(event) => {
                    setStartsOn(event.target.value)
                  }}
                  aria-invalid={Boolean(errors.startsOn) || undefined}
                />
                {errors.startsOn && <FieldError>{errors.startsOn}</FieldError>}
              </Field>
              <Field data-invalid={Boolean(errors.endsOn) || undefined}>
                <FieldLabel htmlFor={endsId}>
                  {m.promotions_ends_on()}
                </FieldLabel>
                <Input
                  id={endsId}
                  type="date"
                  value={endsOn}
                  onChange={(event) => {
                    setEndsOn(event.target.value)
                  }}
                  aria-invalid={Boolean(errors.endsOn) || undefined}
                />
                {errors.endsOn && <FieldError>{errors.endsOn}</FieldError>}
              </Field>
            </div>
            <FieldSet className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FieldLegend>{m.promotions_products()}</FieldLegend>
                <Badge variant="secondary">
                  {m.promotions_product_selected({ count: selected.length })}
                </Badge>
              </div>
              <div className="flex min-w-0 flex-col gap-2">
                <FieldLabel htmlFor={searchId} className="sr-only">
                  {m.promotions_product_search()}
                </FieldLabel>
                <Input
                  id={searchId}
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                  }}
                  placeholder={m.promotions_product_search()}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={filtered.length === 0}
                    onClick={selectFiltered}
                  >
                    {m.promotions_select_filtered()}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={filtered.length === 0}
                    onClick={clearFiltered}
                  >
                    {m.promotions_clear_filtered()}
                  </Button>
                </div>
              </div>
              <div className="flex max-h-72 min-w-0 flex-col gap-1 overflow-x-hidden overflow-y-auto rounded-lg border border-border p-2">
                {filtered.length === 0 ? (
                  <div className="px-2 py-3">
                    <FieldDescription>
                      {m.promotions_products_empty()}
                    </FieldDescription>
                  </div>
                ) : (
                  filtered.map((item) => {
                    const checked = selectedSet.has(item.id)
                    const checkboxId = `${searchId}-item-${item.id}`
                    return (
                      <div
                        key={item.id}
                        className="flex min-w-0 items-start gap-3 rounded-md px-2 py-1.5 hover:bg-muted/60"
                      >
                        <Checkbox
                          id={checkboxId}
                          checked={checked}
                          className="mt-0.5"
                          onCheckedChange={(next) => {
                            toggleProduct(item.id, next)
                          }}
                        />
                        <FieldLabel
                          htmlFor={checkboxId}
                          className="flex min-w-0 flex-1 flex-col items-start gap-0.5"
                        >
                          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="shrink-0 font-mono text-xs text-muted-foreground">
                              {item.code}
                            </span>
                            <span className="min-w-0 font-medium break-words">
                              {item.name}
                            </span>
                          </span>
                          <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <span>{item.categoryName}</span>
                            {!item.isPublished && (
                              <Badge variant="secondary">
                                {m.promotions_product_draft()}
                              </Badge>
                            )}
                            {item.isHidden && (
                              <Badge variant="secondary">
                                {m.promotions_product_hidden()}
                              </Badge>
                            )}
                          </span>
                        </FieldLabel>
                      </div>
                    )
                  })
                )}
              </div>
              {errors.productIds && (
                <FieldError>{errors.productIds}</FieldError>
              )}
              {failure instanceof ApiError &&
                failure.code === "missing-product" && (
                  <FieldError>{m.promotions_missing_product()}</FieldError>
                )}
            </FieldSet>
            {error}
          </FieldGroup>
        </WorkDrawerBody>
        <WorkDrawerFooter isBusy={isBusy}>
          <Button type="submit" disabled={isBusy}>
            {action}
          </Button>
        </WorkDrawerFooter>
      </Form>
    </WorkDrawer>
  )
}

const isInlinePromotionError = (error: unknown) =>
  error instanceof ApiError && error.code === "missing-product"

export function NewPromotionDialog({
  products,
  onClose,
}: Pick<Props, "products" | "onClose">) {
  const create = useMutation(createPromotionMutation)
  const today = todayVietnam()

  return (
    <PromotionForm
      title={m.promotions_add()}
      action={m.promotions_add()}
      initial={{
        name: "",
        percent: 10,
        startsOn: today,
        endsOn: today,
        productIds: [],
      }}
      products={products}
      isBusy={create.isPending}
      failure={create.error}
      error={
        create.isError &&
        !isInlinePromotionError(create.error) && (
          <PromotionError error={create.error} />
        )
      }
      onStart={create.reset}
      onSave={(values) => {
        create.mutate(values, {
          onSuccess: () => {
            finish(m.promotions_added(), onClose)
          },
        })
      }}
      onClose={onClose}
    />
  )
}

export function EditPromotionDialog({ promotion, products, onClose }: Props) {
  const update = useMutation(updatePromotionMutation)
  const { refetch } = useSuspenseQuery(promotionsQuery)
  const [seen, setSeen] = useState(promotion)
  const [isUnread, setIsUnread] = useState(false)
  const { id } = promotion

  const showNewer = async () => {
    const { data } = await refetch()
    const newer = data?.find((other) => other.id === id) ?? seen
    setIsUnread(newer.version === seen.version)
    if (newer.version === seen.version) return
    update.reset()
    setSeen(newer)
  }

  return (
    <PromotionForm
      title={m.promotions_edit_title()}
      action={m.save()}
      initial={{
        name: promotion.name,
        percent: promotion.percent,
        startsOn: promotion.startsOn,
        endsOn: promotion.endsOn,
        productIds: promotion.productIds,
      }}
      products={products}
      isBusy={update.isPending}
      newer={
        seen.version !== promotion.version && (
          <NewerVersion key={seen.version}>
            {seen.status !== promotion.status && (
              <div>
                <PromotionStatus status={seen.status} />
              </div>
            )}
            <PromotionSummary
              promotion={{
                name: seen.name,
                percent: seen.percent,
                startsOn: seen.startsOn,
                endsOn: seen.endsOn,
                productIds: seen.productIds,
              }}
              products={products}
            />
          </NewerVersion>
        )
      }
      failure={update.error}
      error={
        update.isError &&
        (isStale(update.error) ? (
          <StaleNotice
            isUnread={isUnread}
            onShow={() => {
              void showNewer()
            }}
          />
        ) : isInlinePromotionError(update.error) ? null : (
          <PromotionError error={update.error} />
        ))
      }
      onStart={update.reset}
      onSave={(values) => {
        update.mutate(
          { id, version: seen.version, ...values },
          {
            onSuccess: () => {
              finish(m.save_done(), onClose)
            },
          }
        )
      }}
      onClose={onClose}
    />
  )
}

const hideTexts = {
  hide: {
    title: m.promotions_hide_title,
    text: m.promotions_hide_text,
    action: m.promotions_hide,
    done: m.promotions_hidden_done,
  },
  show: {
    title: m.promotions_show_title,
    text: m.promotions_show_text,
    action: m.promotions_show,
    done: m.promotions_shown_done,
  },
}

export function HidePromotionDialog({
  promotion,
  onClose,
}: Omit<Props, "products">) {
  const hide = useMutation(hidePromotionMutation)
  const { data: promotions } = useSuspenseQuery(promotionsQuery)
  const { id, isHidden } = promotion
  const { name, version } =
    promotions.find((other) => other.id === id) ?? promotion
  const texts = hideTexts[isHidden ? "show" : "hide"]

  return (
    <ConfirmDialog
      title={texts.title()}
      text={texts.text({ name })}
      action={texts.action()}
      isBusy={hide.isPending}
      failure={hide.error}
      error={hide.isError && <PromotionError error={hide.error} />}
      onConfirm={() => {
        hide.mutate(
          { id, version, isHidden: !isHidden },
          {
            onSuccess: () => {
              finish(texts.done(), onClose)
            },
          }
        )
      }}
      onClose={onClose}
    />
  )
}
