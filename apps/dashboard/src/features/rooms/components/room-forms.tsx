import {
  IconArrowDown,
  IconArrowUp,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react"
import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { ApiError } from "@workspace/core/errors/api-error"
import { roomSchema } from "@workspace/db/content"
import type { Room } from "@workspace/db/content"
import { photoUrl } from "@workspace/db/photo-sizes"
import type { PhotoMeta } from "@workspace/db/product"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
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
import { Photo } from "@workspace/ui/components/photo"
import { useId, useMemo, useRef, useState } from "react"
import type { ReactNode, SubmitEvent } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { isStale, NewerVersion, StaleNotice } from "@/components/stale-notice"
import {
  EndedNotice,
  WorkDrawer,
  WorkDrawerBody,
  WorkDrawerFooter,
} from "@/components/work-drawer"
import { photoUploadErrorKey, toSlug } from "@/lib/slug"
import type { PhotoUploadErrorKey } from "@/lib/slug"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import {
  createRoomMutation,
  hideRoomMutation,
  roomsQuery,
  updateRoomMutation,
} from "../queries"
import type { RoomProductOption, SavedRoom } from "../schemas"
import { RoomError } from "./room-error"
import { RoomStatus } from "./room-status"
import { RoomSummary } from "./room-summary"

type Props = {
  room: SavedRoom
  products: RoomProductOption[]
  onClose: () => void
}

const uploadErrorMessages: Record<PhotoUploadErrorKey, () => string> = {
  heic: m.products_photo_error_heic,
  too_large: m.products_photo_error_too_large,
  too_many_pixels: m.products_photo_error_too_many_pixels,
  too_slow: m.products_photo_error_too_slow,
  unsupported: m.products_photo_error_unsupported,
  broken: m.products_photo_error_broken,
  busy: m.products_photo_error_busy,
  unavailable: m.products_photo_error_unavailable,
  signed_out: m.products_photo_error_signed_out,
  forbidden: m.products_photo_error_forbidden,
  network: m.products_photo_error_network,
}

const isUploadedPhoto = (value: unknown): value is PhotoMeta & { id: string } =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "string" &&
  "width" in value &&
  typeof value.width === "number" &&
  "height" in value &&
  typeof value.height === "number" &&
  "transparent" in value &&
  typeof value.transparent === "boolean"

const readCode = (value: unknown): string | undefined =>
  typeof value === "object" &&
  value !== null &&
  "code" in value &&
  typeof value.code === "string"
    ? value.code
    : undefined

const fold = (text: string) =>
  text
    .toLowerCase()
    .replaceAll("đ", "d")
    .normalize("NFD")
    .replaceAll(/\p{Mark}/gu, "")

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

const parseFocus = (raw: string) => {
  const trimmed = raw.trim()
  return /^\d+$/.test(trimmed) ? Number(trimmed) : -1
}

type FieldErrors = Partial<
  Record<
    "name" | "slug" | "photoId" | "alt" | "focusX" | "focusY" | "products",
    string
  >
>

function RoomForm({
  title,
  action,
  initial,
  initialPhoto,
  originalSlug,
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
  initial: Room
  initialPhoto?: PhotoMeta
  originalSlug?: string
  products: RoomProductOption[]
  isBusy: boolean
  newer?: ReactNode
  failure: unknown
  error: ReactNode
  onStart: () => void
  onSave: (values: Room) => void
  onClose: () => void
}) {
  const hydrated = useHydrated()
  const nameId = useId()
  const slugId = useId()
  const altId = useId()
  const focusXId = useId()
  const focusYId = useId()
  const searchId = useId()
  const fileRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(initial.name)
  const [slug, setSlug] = useState(initial.slug)
  const [slugEdited, setSlugEdited] = useState(Boolean(originalSlug))
  const [photoId, setPhotoId] = useState(initial.photoId)
  const [photoMeta, setPhotoMeta] = useState<PhotoMeta | undefined>(
    initialPhoto
  )
  const [alt, setAlt] = useState(initial.alt)
  const [focusX, setFocusX] = useState(String(initial.focusX))
  const [focusY, setFocusY] = useState(String(initial.focusY))
  const [selected, setSelected] = useState<Room["products"]>(initial.products)
  const [search, setSearch] = useState("")
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string>()
  const [hasEnded, setHasEnded] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})

  const isDirty =
    name !== initial.name ||
    slug !== initial.slug ||
    photoId !== initial.photoId ||
    alt !== initial.alt ||
    focusX !== String(initial.focusX) ||
    focusY !== String(initial.focusY) ||
    selected.length !== initial.products.length ||
    selected.some(
      (item, index) =>
        item.productId !== initial.products[index]?.productId ||
        item.inPhoto !== initial.products[index]?.inPhoto
    )

  const byId = useMemo(
    () => new Map(products.map((item) => [item.id, item])),
    [products]
  )
  const selectedIds = useMemo(
    () => new Set(selected.map((item) => item.productId)),
    [selected]
  )
  const filtered = useMemo(() => {
    const query = fold(search.trim())
    const pool = products.filter((item) => !selectedIds.has(item.id))
    if (!query) return pool.slice(0, 12)
    return pool
      .filter(
        (item) =>
          fold(item.name).includes(query) ||
          fold(item.code).includes(query) ||
          fold(item.categoryName).includes(query)
      )
      .slice(0, 20)
  }, [products, search, selectedIds])

  const parsedX = Number(focusX)
  const parsedY = Number(focusY)
  const previewX =
    Number.isFinite(parsedX) && parsedX >= 0 && parsedX <= 100 ? parsedX : 50
  const previewY =
    Number.isFinite(parsedY) && parsedY >= 0 && parsedY <= 100 ? parsedY : 50

  const uploadPhoto = async (file: File) => {
    setUploading(true)
    setUploadError(undefined)
    setHasEnded(false)
    try {
      const response = await fetch("/dashboard/api/photos", {
        method: "POST",
        body: file,
        credentials: "same-origin",
      })
      const payload: unknown = await response.json().catch(() => undefined)
      if (!response.ok) {
        const key = photoUploadErrorKey(response.status, readCode(payload))
        if (key === "signed_out") {
          setHasEnded(true)
          return
        }
        setUploadError(uploadErrorMessages[key]())
        return
      }
      if (!isUploadedPhoto(payload)) {
        setUploadError(m.products_photo_error_unavailable())
        return
      }
      setPhotoId(payload.id)
      setPhotoMeta({
        width: payload.width,
        height: payload.height,
        transparent: payload.transparent,
      })
      setErrors((current) => ({ ...current, photoId: undefined }))
    } catch {
      setUploadError(m.products_photo_error_network())
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    onStart()
    const result = roomSchema.safeParse({
      name: name.trim(),
      slug: slug.trim(),
      photoId,
      alt: alt.trim(),
      focusX: parseFocus(focusX),
      focusY: parseFocus(focusY),
      products: selected,
    })
    if (!result.success) {
      const nextErrors: FieldErrors = {}
      for (const issue of result.error.issues) {
        const key = issue.path[0]
        if (key === "name" && !nextErrors.name) {
          nextErrors.name = m.form_required()
        } else if (key === "slug" && !nextErrors.slug) {
          nextErrors.slug = m.rooms_slug_invalid()
        } else if (key === "photoId" && !nextErrors.photoId) {
          nextErrors.photoId = m.rooms_photo_required()
        } else if (key === "alt" && !nextErrors.alt) {
          nextErrors.alt = m.form_required()
        } else if (key === "focusX" && !nextErrors.focusX) {
          nextErrors.focusX = m.products_focus_invalid()
        } else if (key === "focusY" && !nextErrors.focusY) {
          nextErrors.focusY = m.products_focus_invalid()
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
      isBusy={isBusy || uploading}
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
            {hasEnded && <EndedNotice />}
            {newer}
            <Field data-invalid={Boolean(errors.name) || undefined}>
              <FieldLabel htmlFor={nameId}>{m.rooms_name()}</FieldLabel>
              <Input
                id={nameId}
                value={name}
                onChange={(event) => {
                  const next = event.target.value
                  setName(next)
                  if (!slugEdited) setSlug(toSlug(next))
                }}
                placeholder={m.rooms_name_example()}
                autoComplete="off"
                aria-invalid={Boolean(errors.name) || undefined}
              />
              {errors.name && <FieldError>{errors.name}</FieldError>}
            </Field>
            <Field
              data-invalid={
                Boolean(errors.slug) ||
                (failure instanceof ApiError &&
                  failure.code === "slug-taken") ||
                undefined
              }
            >
              <FieldLabel htmlFor={slugId}>{m.rooms_slug()}</FieldLabel>
              <Input
                id={slugId}
                value={slug}
                onChange={(event) => {
                  setSlugEdited(true)
                  setSlug(event.target.value)
                }}
                placeholder={m.rooms_slug_example()}
                autoComplete="off"
                aria-invalid={
                  Boolean(errors.slug) ||
                  (failure instanceof ApiError &&
                    failure.code === "slug-taken") ||
                  undefined
                }
              />
              {originalSlug && slug.trim() && slug.trim() !== originalSlug && (
                <FieldDescription>
                  {m.rooms_slug_changed({ oldSlug: originalSlug })}
                </FieldDescription>
              )}
              {errors.slug && <FieldError>{errors.slug}</FieldError>}
              {failure instanceof ApiError && failure.code === "slug-taken" && (
                <FieldError>{m.rooms_slug_taken()}</FieldError>
              )}
            </Field>
            <FieldSet className="min-w-0">
              <FieldLegend>{m.rooms_photo()}</FieldLegend>
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  aria-label={m.rooms_photo_upload()}
                  disabled={!hydrated || isBusy || uploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) void uploadPhoto(file)
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!hydrated || isBusy || uploading}
                  onClick={() => {
                    fileRef.current?.click()
                  }}
                >
                  <IconUpload aria-hidden="true" data-icon="inline-start" />
                  {uploading
                    ? m.rooms_photo_uploading()
                    : m.rooms_photo_upload()}
                </Button>
              </div>
              {photoId && (
                <div className="aspect-[16/10] w-full overflow-hidden rounded-lg bg-muted">
                  <Photo
                    src={photoUrl(photoId, 800)}
                    alt={alt || name}
                    width={photoMeta?.width ?? 800}
                    height={photoMeta?.height ?? 500}
                    focusX={previewX}
                    focusY={previewY}
                  />
                </div>
              )}
              {uploadError && (
                <Alert variant="destructive">
                  <AlertDescription>{uploadError}</AlertDescription>
                </Alert>
              )}
              {errors.photoId && <FieldError>{errors.photoId}</FieldError>}
              {failure instanceof ApiError &&
                failure.code === "missing-photo" && (
                  <FieldError>{m.rooms_missing_photo()}</FieldError>
                )}
            </FieldSet>
            <Field data-invalid={Boolean(errors.alt) || undefined}>
              <FieldLabel htmlFor={altId}>{m.rooms_alt()}</FieldLabel>
              <Input
                id={altId}
                value={alt}
                onChange={(event) => {
                  setAlt(event.target.value)
                }}
                placeholder={m.rooms_alt_example()}
                aria-invalid={Boolean(errors.alt) || undefined}
              />
              {errors.alt && <FieldError>{errors.alt}</FieldError>}
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field data-invalid={Boolean(errors.focusX) || undefined}>
                <FieldLabel htmlFor={focusXId}>{m.rooms_focus_x()}</FieldLabel>
                <Input
                  id={focusXId}
                  type="number"
                  min={0}
                  max={100}
                  inputMode="numeric"
                  value={focusX}
                  onChange={(event) => {
                    setFocusX(event.target.value)
                  }}
                  aria-invalid={Boolean(errors.focusX) || undefined}
                />
                {errors.focusX && <FieldError>{errors.focusX}</FieldError>}
              </Field>
              <Field data-invalid={Boolean(errors.focusY) || undefined}>
                <FieldLabel htmlFor={focusYId}>{m.rooms_focus_y()}</FieldLabel>
                <Input
                  id={focusYId}
                  type="number"
                  min={0}
                  max={100}
                  inputMode="numeric"
                  value={focusY}
                  onChange={(event) => {
                    setFocusY(event.target.value)
                  }}
                  aria-invalid={Boolean(errors.focusY) || undefined}
                />
                {errors.focusY && <FieldError>{errors.focusY}</FieldError>}
              </Field>
            </div>
            <FieldSet className="min-w-0">
              <FieldLegend>{m.rooms_products()}</FieldLegend>
              {selected.length === 0 ? (
                <FieldDescription>{m.rooms_products_empty()}</FieldDescription>
              ) : (
                <div className="flex min-w-0 flex-col gap-2">
                  {selected.map((entry, index) => {
                    const info = byId.get(entry.productId)
                    const checkId = `${searchId}-in-photo-${entry.productId}`
                    return (
                      <div
                        key={entry.productId}
                        className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                      >
                        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                          <span className="shrink-0 font-mono text-xs text-muted-foreground">
                            {info?.code ?? `#${entry.productId}`}
                          </span>
                          <span className="min-w-0 truncate font-medium">
                            {info?.name ?? `#${entry.productId}`}
                          </span>
                          {info && !info.isPublished && (
                            <Badge variant="secondary">
                              {m.promotions_product_draft()}
                            </Badge>
                          )}
                          {info?.isHidden && (
                            <Badge variant="secondary">
                              {m.promotions_product_hidden()}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1.5">
                            <Checkbox
                              id={checkId}
                              checked={entry.inPhoto}
                              onCheckedChange={(next) => {
                                setSelected((current) =>
                                  current.map((item) =>
                                    item.productId === entry.productId
                                      ? {
                                          productId: item.productId,
                                          inPhoto: next,
                                        }
                                      : item
                                  )
                                )
                              }}
                            />
                            <FieldLabel htmlFor={checkId}>
                              {entry.inPhoto
                                ? m.rooms_in_photo()
                                : m.rooms_suggested()}
                            </FieldLabel>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={m.rooms_up()}
                            disabled={index === 0}
                            onClick={() => {
                              setSelected((current) =>
                                moveItem(current, index, -1)
                              )
                            }}
                          >
                            <IconArrowUp aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={m.rooms_down()}
                            disabled={index === selected.length - 1}
                            onClick={() => {
                              setSelected((current) =>
                                moveItem(current, index, 1)
                              )
                            }}
                          >
                            <IconArrowDown aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={m.rooms_product_remove()}
                            onClick={() => {
                              setSelected((current) =>
                                current.filter(
                                  (item) => item.productId !== entry.productId
                                )
                              )
                            }}
                          >
                            <IconTrash aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
              <FieldLabel htmlFor={searchId} className="sr-only">
                {m.rooms_product_search()}
              </FieldLabel>
              <Input
                id={searchId}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                }}
                placeholder={m.rooms_product_search()}
              />
              <div className="flex max-h-48 min-w-0 flex-col gap-1 overflow-x-hidden overflow-y-auto rounded-lg border border-border p-2">
                {filtered.length === 0 ? (
                  <div className="px-2 py-2">
                    <FieldDescription>
                      {m.promotions_products_empty()}
                    </FieldDescription>
                  </div>
                ) : (
                  filtered.map((item) => (
                    <div
                      key={item.id}
                      className="flex min-w-0 items-center justify-between gap-2 rounded-md px-2 py-1 hover:bg-muted/60"
                    >
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        <span className="shrink-0 font-mono text-xs text-muted-foreground">
                          {item.code}
                        </span>
                        <span className="min-w-0 truncate text-sm">
                          {item.name}
                        </span>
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
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="shrink-0"
                        onClick={() => {
                          setSelected((current) => [
                            ...current,
                            { productId: item.id, inPhoto: true },
                          ])
                        }}
                      >
                        {m.rooms_product_add()}
                      </Button>
                    </div>
                  ))
                )}
              </div>
              {errors.products && <FieldError>{errors.products}</FieldError>}
              {failure instanceof ApiError &&
                failure.code === "missing-product" && (
                  <FieldError>{m.rooms_missing_product()}</FieldError>
                )}
            </FieldSet>
            {error}
          </FieldGroup>
        </WorkDrawerBody>
        <WorkDrawerFooter isBusy={isBusy || uploading}>
          <Button type="submit" disabled={isBusy || uploading}>
            {action}
          </Button>
        </WorkDrawerFooter>
      </Form>
    </WorkDrawer>
  )
}

const isInlineRoomError = (error: unknown) =>
  error instanceof ApiError &&
  (error.code === "slug-taken" ||
    error.code === "missing-photo" ||
    error.code === "missing-product")

export function NewRoomDialog({
  products,
  onClose,
}: Pick<Props, "products" | "onClose">) {
  const create = useMutation(createRoomMutation)

  return (
    <RoomForm
      title={m.rooms_add()}
      action={m.rooms_add()}
      initial={{
        name: "",
        slug: "",
        photoId: "",
        alt: "",
        focusX: 50,
        focusY: 50,
        products: [],
      }}
      products={products}
      isBusy={create.isPending}
      failure={create.error}
      error={
        create.isError &&
        !isInlineRoomError(create.error) && <RoomError error={create.error} />
      }
      onStart={create.reset}
      onSave={(values) => {
        create.mutate(values, {
          onSuccess: () => {
            finish(m.rooms_added(), onClose)
          },
        })
      }}
      onClose={onClose}
    />
  )
}

export function EditRoomDialog({ room, products, onClose }: Props) {
  const update = useMutation(updateRoomMutation)
  const { refetch } = useSuspenseQuery(roomsQuery)
  const [seen, setSeen] = useState(room)
  const [isUnread, setIsUnread] = useState(false)
  const { id } = room

  const showNewer = async () => {
    const { data } = await refetch()
    const newer = data?.find((other) => other.id === id) ?? seen
    setIsUnread(newer.version === seen.version)
    if (newer.version === seen.version) return
    update.reset()
    setSeen(newer)
  }

  return (
    <RoomForm
      title={m.rooms_edit_title()}
      action={m.save()}
      initial={{
        name: room.name,
        slug: room.slug,
        photoId: room.photoId,
        alt: room.alt,
        focusX: room.focusX,
        focusY: room.focusY,
        products: room.products,
      }}
      initialPhoto={room.photo}
      originalSlug={room.slug}
      products={products}
      isBusy={update.isPending}
      newer={
        seen.version !== room.version && (
          <NewerVersion key={seen.version}>
            {seen.isHidden !== room.isHidden && (
              <div>
                <RoomStatus isHidden={seen.isHidden} />
              </div>
            )}
            <RoomSummary
              room={{
                name: seen.name,
                slug: seen.slug,
                photoId: seen.photoId,
                alt: seen.alt,
                focusX: seen.focusX,
                focusY: seen.focusY,
                products: seen.products,
              }}
              photo={seen.photo}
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
        ) : isInlineRoomError(update.error) ? null : (
          <RoomError error={update.error} />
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
    title: m.rooms_hide_title,
    text: m.rooms_hide_text,
    action: m.rooms_hide,
    done: m.rooms_hidden_done,
  },
  show: {
    title: m.rooms_show_title,
    text: m.rooms_show_text,
    action: m.rooms_show,
    done: m.rooms_shown_done,
  },
}

export function HideRoomDialog({ room, onClose }: Omit<Props, "products">) {
  const hide = useMutation(hideRoomMutation)
  const { data: rooms } = useSuspenseQuery(roomsQuery)
  const { id, isHidden } = room
  const { name, version } = rooms.find((other) => other.id === id) ?? room
  const texts = hideTexts[isHidden ? "show" : "hide"]

  return (
    <ConfirmDialog
      title={texts.title()}
      text={texts.text({ name })}
      action={texts.action()}
      isBusy={hide.isPending}
      failure={hide.error}
      error={hide.isError && <RoomError error={hide.error} />}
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
