import {
  IconArrowDown,
  IconArrowUp,
  IconScissors,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { photoUrl } from "@workspace/db/photo-sizes"
import { boxSchema } from "@workspace/db/product"
import type { Box, PhotoMeta } from "@workspace/db/product"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Cutout } from "@workspace/ui/components/cutout"
import {
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Photo } from "@workspace/ui/components/photo"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { cn } from "@workspace/ui/lib/utils"
import { useRef, useState } from "react"

import { m } from "@/paraglide/messages"
import { nextDraftKey } from "../draft"
import type { DraftColour, DraftPhoto } from "../draft"
import { photoUploadErrorKey } from "../slug"
import type { PhotoUploadErrorKey } from "../slug"
import { ProductCutoutDrawer } from "./product-cutout-drawer"
import type { CutoutResult } from "./product-cutout-drawer"

const errorMessages: Record<PhotoUploadErrorKey, () => string> = {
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

const isBox = (value: unknown): value is Box =>
  boxSchema.safeParse(value).success

const isUploadedPhoto = (
  value: unknown
): value is PhotoMeta & { id: string; box?: Box | null } =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "string" &&
  "width" in value &&
  typeof value.width === "number" &&
  "height" in value &&
  typeof value.height === "number" &&
  "transparent" in value &&
  typeof value.transparent === "boolean" &&
  (!("box" in value) || value.box === null || isBox(value.box))

const readCode = (value: unknown): string | undefined =>
  typeof value === "object" &&
  value !== null &&
  "code" in value &&
  typeof value.code === "string"
    ? value.code
    : undefined

const movePhoto = <T,>(items: T[], index: number, delta: -1 | 1): T[] => {
  const next = index + delta
  const target = items[next]
  const current = items[index]
  if (target === undefined || current === undefined) return items
  const copy = [...items]
  copy[index] = target
  copy[next] = current
  return copy
}

type UploadEntry = { id: string; name: string }

export function ProductPhotosEditor({
  productName,
  colours,
  photos,
  photoMeta,
  tileScale,
  hanging,
  disabled = false,
  error,
  onChange,
  onPhotoMeta,
  onSessionEnded,
}: {
  productName: string
  colours: DraftColour[]
  photos: DraftPhoto[]
  photoMeta: Record<string, PhotoMeta>
  tileScale: number
  hanging: boolean
  disabled?: boolean
  error?: string
  onChange: (updater: (current: DraftPhoto[]) => DraftPhoto[]) => void
  onPhotoMeta: (id: string, meta: PhotoMeta) => void
  onSessionEnded: () => void
}) {
  const hydrated = useHydrated()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState<UploadEntry[]>([])
  const [uploadErrors, setUploadErrors] = useState<UploadEntry[]>([])
  const [cutoutKey, setCutoutKey] = useState<string | null>(null)

  const isLocked = !hydrated || disabled
  const activeCutout =
    cutoutKey !== null ? photos.find((p) => p.key === cutoutKey) : undefined
  const activeCutoutMeta = activeCutout
    ? photoMeta[activeCutout.photoId]
    : undefined

  const uploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploadErrors([])
    const list = [...files]

    for (const file of list) {
      const uploadId = nextDraftKey("up")
      setUploading((prev) => [...prev, { id: uploadId, name: file.name }])
      try {
        // oxlint-disable-next-line no-await-in-loop -- spec requires one photo per request
        const response = await fetch("/dashboard/api/photos", {
          method: "POST",
          body: file,
          credentials: "same-origin",
        })
        if (response.status === 499) continue
        // oxlint-disable-next-line no-await-in-loop -- reads response body for this file
        const payload: unknown = await response.json().catch(() => undefined)
        if (!response.ok) {
          const key = photoUploadErrorKey(response.status, readCode(payload))
          if (key === "signed_out") onSessionEnded()
          setUploadErrors((prev) => [
            ...prev,
            { id: uploadId, name: `${file.name}: ${errorMessages[key]()}` },
          ])
          continue
        }
        if (!isUploadedPhoto(payload)) {
          setUploadErrors((prev) => [
            ...prev,
            {
              id: uploadId,
              name: `${file.name}: ${m.products_photo_error_unavailable()}`,
            },
          ])
          continue
        }
        onPhotoMeta(payload.id, {
          width: payload.width,
          height: payload.height,
          transparent: payload.transparent,
        })
        const computedBox = payload.transparent ? (payload.box ?? null) : null
        onChange((current) => {
          if (current.length >= 60) return current
          const hasMain = current.some(
            (p) => p.role === "main" && p.colourKey === null
          )
          const role =
            !hasMain && payload.transparent && computedBox !== null
              ? "main"
              : "extra"
          const baseName = productName.trim() || "Sản phẩm"
          return [
            ...current,
            {
              key: nextDraftKey("p"),
              photoId: payload.id,
              colourKey: null,
              role,
              alt:
                role === "main"
                  ? baseName
                  : `${baseName} - ảnh ${current.length + 1}`,
              focusX: "50",
              focusY: "50",
              box: computedBox,
            },
          ]
        })
      } catch {
        setUploadErrors((prev) => [
          ...prev,
          {
            id: uploadId,
            name: `${file.name}: ${m.products_photo_error_network()}`,
          },
        ])
      } finally {
        setUploading((prev) => prev.filter((entry) => entry.id !== uploadId))
      }
    }
  }

  const updatePhoto = (key: string, patch: Partial<DraftPhoto>) => {
    onChange((current) =>
      current.map((p) => (p.key === key ? { ...p, ...patch } : p))
    )
  }

  const applyCutout = (targetKey: string, result: CutoutResult) => {
    onPhotoMeta(result.id, {
      width: result.width,
      height: result.height,
      transparent: true,
    })
    onChange((current) => {
      const target = current.find((p) => p.key === targetKey)
      if (!target) return current
      const hasMainForColour = current.some(
        (p) =>
          p.key !== targetKey &&
          p.role === "main" &&
          p.colourKey === target.colourKey
      )
      return current.map((p) =>
        p.key === targetKey
          ? {
              ...p,
              photoId: result.id,
              box: result.box,
              role: hasMainForColour ? p.role : "main",
            }
          : p
      )
    })
  }

  return (
    <FieldSet>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FieldLegend>{m.products_photos()}</FieldLegend>
        <Button
          variant="secondary"
          size="sm"
          disabled={isLocked || photos.length >= 60}
          onClick={() => fileInputRef.current?.click()}
        >
          <IconUpload aria-hidden="true" data-icon="inline-start" />
          {m.products_photo_upload()}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{m.products_photo_hint()}</p>
      <Input
        ref={fileInputRef}
        id="product-photo-upload"
        type="file"
        aria-label={m.products_photo_upload()}
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif,.heic,.heif"
        disabled={isLocked || photos.length >= 60}
        className="hidden"
        onChange={(event) => {
          void uploadFiles(event.target.files)
          event.target.value = ""
        }}
      />
      {uploading.map((entry) => (
        <p key={entry.id} className="text-sm text-muted-foreground">
          {m.products_photo_uploading({ name: entry.name })}
        </p>
      ))}
      {uploadErrors.length > 0 && (
        <Alert variant="destructive">
          <AlertDescription>
            <ul className="flex flex-col gap-1">
              {uploadErrors.map((err) => (
                <li key={err.id}>{err.name}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      {error && <FieldError>{error}</FieldError>}
      {photos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {m.products_photos_empty()}
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          {photos.map((item, index) => {
            const meta = photoMeta[item.photoId]
            const width = meta?.width ?? 400
            const height = meta?.height ?? 400
            const fx = Number(item.focusX)
            const fy = Number(item.focusY)
            const assignedColour = colours.find((c) => c.key === item.colourKey)
            return (
              <div
                key={item.key}
                className="flex flex-col gap-3 sm:flex-row sm:items-start"
              >
                <div className="flex shrink-0 flex-col items-start gap-2">
                  <div
                    className={cn(
                      "[container-type:size] flex size-24 justify-center overflow-hidden rounded-lg bg-tone",
                      hanging ? "items-start" : "items-end"
                    )}
                  >
                    {meta?.transparent && item.box ? (
                      <Cutout
                        src={photoUrl(item.photoId, Math.min(400, width))}
                        width={width}
                        height={height}
                        frame={item.box}
                        scale={90}
                        alt={item.alt || productName || m.products_photos()}
                      />
                    ) : (
                      <Photo
                        src={photoUrl(item.photoId, Math.min(400, width))}
                        width={width}
                        height={height}
                        focusX={
                          Number.isFinite(fx)
                            ? Math.min(100, Math.max(0, fx))
                            : 50
                        }
                        focusY={
                          Number.isFinite(fy)
                            ? Math.min(100, Math.max(0, fy))
                            : 50
                        }
                        alt={item.alt || productName || m.products_photos()}
                      />
                    )}
                  </div>
                  {meta?.transparent && item.box && (
                    <Badge variant="secondary">
                      {m.products_photo_cutout()}
                    </Badge>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isLocked}
                    onClick={() => setCutoutKey(item.key)}
                  >
                    <IconScissors aria-hidden="true" data-icon="inline-start" />
                    {m.products_photo_cutout_action()}
                  </Button>
                </div>
                <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <FieldLabel htmlFor={`photo-role-${index}`}>
                      {m.products_photo_role()}
                    </FieldLabel>
                    <Select
                      value={item.role}
                      disabled={isLocked}
                      onValueChange={(value) => {
                        if (value === "main" || value === "extra") {
                          updatePhoto(item.key, { role: value })
                        }
                      }}
                    >
                      <SelectTrigger
                        id={`photo-role-${index}`}
                        className="w-full"
                      >
                        <SelectValue>
                          {item.role === "main"
                            ? m.products_photo_role_main()
                            : m.products_photo_role_extra()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="main">
                          {m.products_photo_role_main()}
                        </SelectItem>
                        <SelectItem value="extra">
                          {m.products_photo_role_extra()}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel htmlFor={`photo-colour-${index}`}>
                      {m.products_photo_colour()}
                    </FieldLabel>
                    <Select
                      value={item.colourKey ?? "__all__"}
                      disabled={isLocked}
                      onValueChange={(value) =>
                        updatePhoto(item.key, {
                          colourKey:
                            !value || value === "__all__" ? null : value,
                        })
                      }
                    >
                      <SelectTrigger
                        id={`photo-colour-${index}`}
                        className="w-full"
                      >
                        <SelectValue>
                          {assignedColour?.name ??
                            m.products_photo_colour_all()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__all__">
                          {m.products_photo_colour_all()}
                        </SelectItem>
                        {colours.map((c) => (
                          <SelectItem key={c.key} value={c.key}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <FieldLabel htmlFor={`photo-alt-${index}`}>
                      {m.products_photo_alt()}
                    </FieldLabel>
                    <Input
                      id={`photo-alt-${index}`}
                      value={item.alt}
                      disabled={disabled}
                      placeholder={m.products_photo_alt_example()}
                      onChange={(event) =>
                        updatePhoto(item.key, { alt: event.target.value })
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel htmlFor={`photo-fx-${index}`}>
                      {m.products_photo_focus_x()}
                    </FieldLabel>
                    <Input
                      id={`photo-fx-${index}`}
                      inputMode="numeric"
                      value={item.focusX}
                      disabled={disabled}
                      onChange={(event) =>
                        updatePhoto(item.key, { focusX: event.target.value })
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel htmlFor={`photo-fy-${index}`}>
                      {m.products_photo_focus_y()}
                    </FieldLabel>
                    <Input
                      id={`photo-fy-${index}`}
                      inputMode="numeric"
                      value={item.focusY}
                      disabled={disabled}
                      onChange={(event) =>
                        updatePhoto(item.key, { focusY: event.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="flex items-start gap-1 sm:flex-col">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={m.products_up()}
                    disabled={isLocked || index === 0}
                    onClick={() =>
                      onChange((current) => movePhoto(current, index, -1))
                    }
                  >
                    <IconArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={m.products_down()}
                    disabled={isLocked || index === photos.length - 1}
                    onClick={() =>
                      onChange((current) => movePhoto(current, index, 1))
                    }
                  >
                    <IconArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={m.products_photo_remove()}
                    disabled={isLocked}
                    onClick={() =>
                      onChange((current) =>
                        current.filter((p) => p.key !== item.key)
                      )
                    }
                  >
                    <IconTrash aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {activeCutout && activeCutoutMeta && (
        <ProductCutoutDrawer
          key={activeCutout.key}
          photoId={activeCutout.photoId}
          width={activeCutoutMeta.width}
          height={activeCutoutMeta.height}
          alt={activeCutout.alt || productName || m.products_photos()}
          tileScale={tileScale}
          hanging={hanging}
          onApply={(result) => applyCutout(activeCutout.key, result)}
          onSessionEnded={onSessionEnded}
          onClose={() => setCutoutKey(null)}
        />
      )}
    </FieldSet>
  )
}
