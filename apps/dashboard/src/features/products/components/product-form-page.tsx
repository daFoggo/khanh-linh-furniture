import {
  IconArrowLeft,
  IconHistory,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react"
import { useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query"
import {
  Link,
  useBlocker,
  useHydrated,
  useNavigate,
} from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { isLoadingForOther } from "@workspace/core/request/load-for-other"
import type {
  AdminCategory,
  AdminProductDetail,
  PhotoMeta,
  Product,
} from "@workspace/db/product"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Form } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import { Page } from "@workspace/ui/components/page"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { Textarea } from "@workspace/ui/components/textarea"
import { toast } from "@workspace/ui/components/toast"
import { useRef, useState } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { isStale, NewerVersion, StaleNotice } from "@/components/stale-notice"
import { useWork } from "@/components/use-work"
import { EndedNotice, UnsureContext, useUnsure } from "@/components/work-drawer"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import {
  apiFieldErrors,
  draftSignature,
  nextDraftKey,
  parseDraft,
  toDraft,
} from "../draft"
import type { ProductDraft, ProductFieldErrors } from "../draft"
import {
  createProductMutation,
  hideProductMutation,
  productCategoriesQuery,
  productDetailQuery,
  updateProductMutation,
} from "../queries"
import { defaultTileScale, toSlug } from "../slug"
import { draftErrorText, ProductError } from "./product-error"
import { ProductHistoryDialog } from "./product-history-dialog"
import { ProductOptionsEditor } from "./product-options-editor"
import { ProductPhotosEditor } from "./product-photos-editor"
import { ProductStatus, SaleBadge } from "./product-status"
import { ProductSummary } from "./product-summary"

const blankProduct = (category: AdminCategory | undefined): Product => ({
  slug: "",
  name: "",
  categoryId: category?.id ?? 1,
  material: "",
  description: "",
  specs: [],
  customSize: false,
  bestSeller: false,
  wide: false,
  hanging: false,
  tileScale: defaultTileScale(category?.slug),
  colours: [],
  sizes: [{ name: "Tiêu chuẩn", width: 100, depth: 60, height: 75 }],
  variants: [
    {
      colour: null,
      size: "Tiêu chuẩn",
      price: 1_000_000,
      stock: { state: "in-stock" },
    },
  ],
  photos: [],
})

type ModalWork = "history" | "hide"

export function ProductFormPage({ detail }: { detail?: AdminProductDetail }) {
  const { data: categories } = useSuspenseQuery(productCategoriesQuery)
  const navigate = useNavigate()
  const hydrated = useHydrated()
  const isEdit = detail !== undefined

  const [initialDraft] = useState<ProductDraft>(() =>
    toDraft(detail?.product ?? blankProduct(categories[0]))
  )
  const [draft, setDraft] = useState<ProductDraft>(initialDraft)
  const [baseline, setBaseline] = useState<string>(() =>
    draftSignature(initialDraft)
  )
  const [restoreGen, setRestoreGen] = useState(0)
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [photoMeta, setPhotoMeta] = useState<Record<string, PhotoMeta>>(
    () => detail?.photoMeta ?? {}
  )
  const [seen, setSeen] = useState<AdminProductDetail | undefined>(detail)
  const [loadedVersion, setLoadedVersion] = useState<number | undefined>(
    detail?.version
  )
  const [isUnread, setIsUnread] = useState(false)
  const [hasEnded, setHasEnded] = useState(false)
  const [clientErrors, setClientErrors] = useState<ProductFieldErrors>({})
  const [askDiscard, setAskDiscard] = useState(false)
  const allowNextNavigation = useRef(false)

  const create = useMutation(createProductMutation)
  const update = useMutation(updateProductMutation)
  const detailQuery = useQuery({
    ...productDetailQuery(detail?.id ?? 1),
    enabled: isEdit,
  })
  const activeError = isEdit ? update.error : create.error
  const isSaving = create.isPending || update.isPending
  const isBusy = isSaving || create.isSuccess
  const isLocked = !hydrated || isBusy
  const isUnsure = useUnsure(activeError)
  const isDirty = draftSignature(draft) !== baseline
  const serverFieldErrors = apiFieldErrors(activeError)
  const hasMappedServerError = Object.keys(serverFieldErrors).length > 0
  const fieldErrors: ProductFieldErrors = {
    ...serverFieldErrors,
    ...clientErrors,
  }

  const reloadAfterRestore = async (): Promise<boolean> => {
    const res = await detailQuery.refetch()
    if (!res.data || res.isError) return false
    const nextDraft = toDraft(res.data.product)
    setSeen(res.data)
    setLoadedVersion(res.data.version)
    setDraft(nextDraft)
    setBaseline(draftSignature(nextDraft))
    setRestoreGen((prev) => prev + 1)
    setClientErrors({})
    update.reset()
    setPhotoMeta((prev) => ({ ...prev, ...res.data.photoMeta }))
    return true
  }

  const [workWindow, open] = useWork((work: ModalWork, onClose) => {
    if (!detail) return null
    if (work === "history") {
      return (
        <ProductHistoryDialog
          id={detail.id}
          name={draft.name || detail.product.name}
          isHidden={seen?.hiddenAt !== null}
          isDirty={isDirty}
          onRestored={reloadAfterRestore}
          onClose={onClose}
        />
      )
    }
    return (
      <HideProductConfirm
        detail={seen ?? detail}
        name={draft.name || detail.product.name}
        onChanged={(nextHiddenAt, nextVersion) => {
          setLoadedVersion((prev) =>
            seen?.version === prev ? nextVersion : prev
          )
          setSeen((prev) =>
            prev
              ? { ...prev, hiddenAt: nextHiddenAt, version: nextVersion }
              : prev
          )
        }}
        onClose={onClose}
      />
    )
  })

  const blocker = useBlocker({
    disabled: !isDirty,
    enableBeforeUnload: () =>
      !allowNextNavigation.current && !isLoadingForOther(),
    shouldBlockFn: ({ next }) => {
      if (allowNextNavigation.current) {
        allowNextNavigation.current = false
        return false
      }
      if (next.routeId === "/login") {
        setHasEnded(true)
        return true
      }
      if (!isSaving) setAskDiscard(true)
      return true
    },
    withResolver: true,
  })

  const updateDraft = (updater: (current: ProductDraft) => ProductDraft) => {
    setClientErrors({})
    setDraft(updater)
  }

  const patch = (next: Partial<ProductDraft>) => {
    updateDraft((current) => ({ ...current, ...next }))
  }

  const currentCategory = categories.find((c) => c.id === draft.categoryId)
  const presetScale = defaultTileScale(currentCategory?.slug)
  const isPublished = (seen?.publishedAt ?? null) !== null

  const showNewer = async () => {
    if (!isEdit) return
    const res = await detailQuery.refetch()
    const newer = res.data ?? seen
    if (!newer || !seen) return
    setIsUnread(newer.version === seen.version)
    if (newer.version === seen.version) return
    update.reset()
    setSeen(newer)
    setPhotoMeta((prev) => ({ ...prev, ...newer.photoMeta }))
  }

  const handleSave = (publish: boolean) => {
    setClientErrors({})
    create.reset()
    update.reset()
    const parsed = parseDraft(draft)
    if (!parsed.ok) {
      setClientErrors(parsed.fieldErrors)
      return
    }

    if (!isEdit) {
      create.mutate(
        { product: parsed.data, publish },
        {
          onSuccess: ({ id }) => {
            allowNextNavigation.current = true
            toast.add({
              type: "success",
              title: publish
                ? m.products_added_published()
                : m.products_added(),
            })
            void navigate({
              to: "/products/$id",
              params: { id: String(id) },
            }).catch(() => {
              allowNextNavigation.current = false
            })
          },
        }
      )
      return
    }

    const savedSignature = draftSignature(draft)
    update.mutate(
      {
        id: detail.id,
        version: (seen ?? detail).version,
        product: parsed.data,
        ...(publish && !isPublished ? { publish: true } : {}),
      },
      {
        onSuccess: ({ version }) => {
          setBaseline(savedSignature)
          setLoadedVersion(version)
          setSeen((prev) =>
            prev
              ? {
                  ...prev,
                  version,
                  publishedAt:
                    publish && !prev.publishedAt
                      ? new Date()
                      : prev.publishedAt,
                  product: parsed.data,
                }
              : prev
          )
          toast.add({
            type: "success",
            title:
              publish && !isPublished
                ? m.products_published_done()
                : m.save_done(),
          })
        },
      }
    )
  }

  const nameError = draftErrorText(fieldErrors.name)
  const slugError = draftErrorText(fieldErrors.slug)
  const materialError = draftErrorText(fieldErrors.material)
  const descriptionError = draftErrorText(fieldErrors.description)
  const tileScaleError = draftErrorText(fieldErrors.tileScale)
  const specsError = draftErrorText(fieldErrors.specs)
  const photosError = draftErrorText(fieldErrors.photos)

  return (
    <UnsureContext value={isUnsure}>
      <Page>
        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink
            variant="ghost"
            size="sm"
            render={<Link to="/products" activeOptions={{ exact: true }} />}
          >
            <IconArrowLeft aria-hidden="true" data-icon="inline-start" />
            {m.products_heading()}
          </ButtonLink>
        </div>
        <PageHeading
          title={
            isEdit
              ? m.products_edit_title({ code: detail.code })
              : m.products_new_title()
          }
        >
          {isEdit && (
            <div className="flex flex-wrap items-center gap-2">
              <ProductStatus
                publishedAt={seen?.publishedAt ?? null}
                hiddenAt={seen?.hiddenAt ?? null}
              />
              <SaleBadge hasActiveSale={seen?.hasActiveSale ?? false} />
              <Button
                variant="secondary"
                size="sm"
                disabled={isLocked}
                onClick={() => open("history")}
              >
                <IconHistory aria-hidden="true" data-icon="inline-start" />
                {m.history()}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={isLocked}
                onClick={() => open("hide")}
              >
                {seen?.hiddenAt !== null
                  ? m.products_show()
                  : m.products_hide()}
              </Button>
            </div>
          )}
        </PageHeading>

        <Card>
          <CardContent>
            <Form
              onSubmit={(event) => {
                event.preventDefault()
                handleSave(false)
              }}
            >
              <div className="flex flex-col gap-8">
                {hasEnded && <EndedNotice />}
                {isEdit && seen && seen.version !== loadedVersion && (
                  <NewerVersion key={seen.version}>
                    <ProductSummary
                      product={seen.product}
                      photoMeta={seen.photoMeta}
                    />
                  </NewerVersion>
                )}

                <FieldSet>
                  <FieldLegend>{m.products_heading()}</FieldLegend>
                  <FieldGroup>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="flex flex-col gap-1">
                        <FieldLabel htmlFor="product-name">
                          {m.products_name()}
                        </FieldLabel>
                        <Input
                          id="product-name"
                          value={draft.name}
                          disabled={isBusy}
                          aria-invalid={nameError ? true : undefined}
                          placeholder={m.products_name_example()}
                          onChange={(event) => {
                            const name = event.target.value
                            patch({
                              name,
                              ...(!isPublished && !slugTouched
                                ? { slug: toSlug(name) }
                                : {}),
                            })
                          }}
                        />
                        {nameError && <FieldError>{nameError}</FieldError>}
                      </div>
                      <div className="flex flex-col gap-1">
                        <FieldLabel htmlFor="product-slug">
                          {m.products_slug()}
                        </FieldLabel>
                        <Input
                          id="product-slug"
                          value={draft.slug}
                          placeholder={m.products_slug_example()}
                          disabled={isPublished || isBusy}
                          aria-invalid={slugError ? true : undefined}
                          onChange={(event) => {
                            setSlugTouched(true)
                            patch({ slug: event.target.value })
                          }}
                        />
                        <span className="text-xs text-muted-foreground">
                          {isPublished
                            ? m.products_slug_locked()
                            : m.products_slug_hint()}
                        </span>
                        {slugError && <FieldError>{slugError}</FieldError>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="flex flex-col gap-1">
                        <FieldLabel htmlFor="product-category">
                          {m.products_category()}
                        </FieldLabel>
                        <Select
                          value={String(draft.categoryId)}
                          disabled={isLocked}
                          onValueChange={(value) => {
                            const picked = categories.find(
                              (c) => String(c.id) === value
                            )
                            if (picked) patch({ categoryId: picked.id })
                          }}
                        >
                          <SelectTrigger
                            id="product-category"
                            className="w-full"
                          >
                            <SelectValue>
                              {currentCategory?.name ?? ""}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((c) => (
                              <SelectItem key={c.id} value={String(c.id)}>
                                {c.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <FieldLabel htmlFor="product-material">
                          {m.products_material()}
                        </FieldLabel>
                        <Input
                          id="product-material"
                          value={draft.material}
                          disabled={isBusy}
                          aria-invalid={materialError ? true : undefined}
                          placeholder={m.products_material_example()}
                          onChange={(event) =>
                            patch({ material: event.target.value })
                          }
                        />
                        {materialError && (
                          <FieldError>{materialError}</FieldError>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <FieldLabel htmlFor="product-desc">
                        {m.products_desc()}
                      </FieldLabel>
                      <Textarea
                        id="product-desc"
                        value={draft.description}
                        disabled={isBusy}
                        aria-invalid={descriptionError ? true : undefined}
                        placeholder={m.products_description_example()}
                        onChange={(event) =>
                          patch({ description: event.target.value })
                        }
                      />
                      {descriptionError && (
                        <FieldError>{descriptionError}</FieldError>
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-end gap-3">
                        <div className="flex w-44 flex-col gap-1">
                          <FieldLabel htmlFor="product-scale">
                            {m.products_tile_scale()}
                          </FieldLabel>
                          <Input
                            id="product-scale"
                            inputMode="numeric"
                            value={draft.tileScale}
                            disabled={isBusy}
                            aria-invalid={tileScaleError ? true : undefined}
                            onChange={(event) =>
                              patch({ tileScale: event.target.value })
                            }
                          />
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isLocked}
                          onClick={() =>
                            patch({ tileScale: String(presetScale) })
                          }
                        >
                          {m.products_tile_scale_preset({ value: presetScale })}
                        </Button>
                      </div>
                      {tileScaleError && (
                        <FieldError>{tileScaleError}</FieldError>
                      )}
                    </div>
                  </FieldGroup>
                </FieldSet>

                <FieldSet>
                  <FieldLegend>{m.products_flags()}</FieldLegend>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-2 py-1">
                      <FieldLabel htmlFor="flag-custom">
                        {m.products_custom_size()}
                      </FieldLabel>
                      <Switch
                        id="flag-custom"
                        checked={draft.customSize}
                        disabled={isLocked}
                        onCheckedChange={(checked) =>
                          patch({ customSize: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 py-1">
                      <FieldLabel htmlFor="flag-best">
                        {m.products_best_seller()}
                      </FieldLabel>
                      <Switch
                        id="flag-best"
                        checked={draft.bestSeller}
                        disabled={isLocked}
                        onCheckedChange={(checked) =>
                          patch({ bestSeller: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 py-1">
                      <FieldLabel htmlFor="flag-wide">
                        {m.products_wide()}
                      </FieldLabel>
                      <Switch
                        id="flag-wide"
                        checked={draft.wide}
                        disabled={isLocked}
                        onCheckedChange={(checked) => patch({ wide: checked })}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 py-1">
                      <FieldLabel htmlFor="flag-hanging">
                        {m.products_hanging()}
                      </FieldLabel>
                      <Switch
                        id="flag-hanging"
                        checked={draft.hanging}
                        disabled={isLocked}
                        onCheckedChange={(checked) =>
                          patch({ hanging: checked })
                        }
                      />
                    </div>
                  </div>
                </FieldSet>

                <FieldSet data-invalid={Boolean(specsError) || undefined}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <FieldLegend>{m.products_specs()}</FieldLegend>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isLocked || draft.specs.length >= 30}
                      onClick={() =>
                        updateDraft((current) => ({
                          ...current,
                          specs: [
                            ...current.specs,
                            { key: nextDraftKey("sp"), label: "", value: "" },
                          ],
                        }))
                      }
                    >
                      <IconPlus aria-hidden="true" data-icon="inline-start" />
                      {m.products_add_spec()}
                    </Button>
                  </div>
                  {specsError && <FieldError>{specsError}</FieldError>}
                  {draft.specs.length > 0 && (
                    <div className="flex flex-col gap-3">
                      {draft.specs.map((spec, index) => (
                        <FieldSet
                          key={spec.key}
                          aria-label={m.products_spec_at({ place: index + 1 })}
                          className="min-w-0 flex-row flex-wrap items-end gap-2"
                        >
                          <div className="flex min-w-36 flex-1 flex-col gap-1">
                            <FieldLabel htmlFor={`spec-label-${index}`}>
                              {m.products_spec_label()}
                            </FieldLabel>
                            <Input
                              id={`spec-label-${index}`}
                              value={spec.label}
                              disabled={isBusy}
                              placeholder={m.products_spec_label_example()}
                              onChange={(event) => {
                                const label = event.target.value
                                updateDraft((current) => ({
                                  ...current,
                                  specs: current.specs.map((s) =>
                                    s.key === spec.key ? { ...s, label } : s
                                  ),
                                }))
                              }}
                            />
                          </div>
                          <div className="flex min-w-36 flex-1 flex-col gap-1">
                            <FieldLabel htmlFor={`spec-value-${index}`}>
                              {m.products_spec_value()}
                            </FieldLabel>
                            <Input
                              id={`spec-value-${index}`}
                              value={spec.value}
                              disabled={isBusy}
                              placeholder={m.products_spec_value_example()}
                              onChange={(event) => {
                                const value = event.target.value
                                updateDraft((current) => ({
                                  ...current,
                                  specs: current.specs.map((s) =>
                                    s.key === spec.key ? { ...s, value } : s
                                  ),
                                }))
                              }}
                            />
                          </div>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={m.products_delete_row()}
                            disabled={isLocked}
                            onClick={() =>
                              updateDraft((current) => ({
                                ...current,
                                specs: current.specs.filter(
                                  (s) => s.key !== spec.key
                                ),
                              }))
                            }
                          >
                            <IconTrash aria-hidden="true" />
                          </Button>
                        </FieldSet>
                      ))}
                    </div>
                  )}
                </FieldSet>

                <ProductOptionsEditor
                  key={restoreGen}
                  draft={draft}
                  disabled={isBusy}
                  fieldErrors={fieldErrors}
                  onChange={updateDraft}
                />

                <ProductPhotosEditor
                  productName={draft.name}
                  colours={draft.colours}
                  photos={draft.photos}
                  photoMeta={photoMeta}
                  tileScale={(() => {
                    const parsed = Number(draft.tileScale.trim())
                    return Number.isInteger(parsed) &&
                      parsed >= 10 &&
                      parsed <= 100
                      ? parsed
                      : 100
                  })()}
                  hanging={draft.hanging}
                  disabled={isBusy}
                  error={photosError}
                  onChange={(updater) =>
                    updateDraft((current) => ({
                      ...current,
                      photos: updater(current.photos),
                    }))
                  }
                  onPhotoMeta={(id, meta) =>
                    setPhotoMeta((prev) => ({ ...prev, [id]: meta }))
                  }
                  onSessionEnded={() => setHasEnded(true)}
                />

                {activeError &&
                  (isStale(activeError) ? (
                    <StaleNotice
                      isUnread={isUnread}
                      onShow={() => {
                        void showNewer()
                      }}
                    />
                  ) : hasMappedServerError ? null : (
                    <ProductError error={activeError} />
                  ))}

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" disabled={isLocked}>
                    {isPublished ? m.save() : m.products_save_draft()}
                  </Button>
                  {!isPublished && !seen?.hiddenAt && (
                    <Button
                      variant="secondary"
                      disabled={isLocked}
                      onClick={() => handleSave(true)}
                    >
                      {m.products_publish()}
                    </Button>
                  )}
                </div>
              </div>
            </Form>
          </CardContent>
        </Card>

        {workWindow}

        <AlertDialog
          open={askDiscard && blocker.status === "blocked"}
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              setAskDiscard(false)
              blocker.reset?.()
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{m.discard_title()}</AlertDialogTitle>
              <AlertDialogDescription>
                {isUnsure ? m.discard_text_unsure() : m.discard_text()}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{m.discard_keep()}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setAskDiscard(false)
                  create.reset()
                  blocker.proceed?.()
                }}
              >
                {m.discard()}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Page>
    </UnsureContext>
  )
}

function HideProductConfirm({
  detail,
  name,
  onChanged,
  onClose,
}: {
  detail: AdminProductDetail
  name: string
  onChanged: (hiddenAt: Date | null, version: number) => void
  onClose: () => void
}) {
  const hide = useMutation(hideProductMutation)
  const isHidden = detail.hiddenAt !== null

  return (
    <ConfirmDialog
      title={isHidden ? m.products_show_title() : m.products_hide_title()}
      text={
        isHidden
          ? m.products_show_text({ name })
          : m.products_hide_text({ name })
      }
      action={isHidden ? m.products_show() : m.products_hide()}
      isBusy={hide.isPending}
      failure={hide.error}
      error={hide.isError && <ProductError error={hide.error} />}
      onConfirm={() => {
        hide.mutate(
          { id: detail.id, version: detail.version, isHidden: !isHidden },
          {
            onSuccess: () => {
              onChanged(isHidden ? null : new Date(), detail.version + 1)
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
