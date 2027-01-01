import { IconScissors, IconUpload } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { photoUrl, photoWidths } from "@workspace/db/photo-sizes"
import { boxSchema } from "@workspace/db/product"
import type { Box, PhotoMeta } from "@workspace/db/product"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { CropFrame } from "@workspace/ui/components/crop-frame"
import { Cutout } from "@workspace/ui/components/cutout"
import { Input } from "@workspace/ui/components/input"
import { ProductTileMedia } from "@workspace/ui/components/product-tile"
import { Spinner } from "@workspace/ui/components/spinner"
import { useCallback, useRef, useState } from "react"

import {
  EndedNotice,
  WorkDrawer,
  WorkDrawerBody,
  WorkDrawerFooter,
} from "@/components/work-drawer"
import { m } from "@/paraglide/messages"
import { cutoutErrorKey, photoUploadErrorKey } from "../slug"
import type { CutoutErrorKey, PhotoUploadErrorKey } from "../slug"

export type CutoutResult = PhotoMeta & {
  id: string
  transparent: true
  box: Box
}

const defaultCrop: Box = { x: 50, y: 50, width: 900, height: 900 }

const isBox = (value: unknown): value is Box =>
  boxSchema.safeParse(value).success

const isCutoutResult = (value: unknown): value is CutoutResult =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "string" &&
  "width" in value &&
  typeof value.width === "number" &&
  "height" in value &&
  typeof value.height === "number" &&
  "transparent" in value &&
  value.transparent === true &&
  "box" in value &&
  isBox(value.box)

const isUploadedResponse = (
  value: unknown
): value is PhotoMeta & { id: string; box: Box | null } =>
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
  "box" in value &&
  (value.box === null || isBox(value.box))

const readCode = (value: unknown): string | undefined =>
  typeof value === "object" &&
  value !== null &&
  "code" in value &&
  typeof value.code === "string"
    ? value.code
    : undefined

const cutoutErrors: Record<CutoutErrorKey, () => string> = {
  not_configured: m.products_photo_cutout_error_not_configured,
  not_found: m.products_photo_cutout_error_not_found,
  invalid_crop: m.products_photo_cutout_error_invalid_crop,
  cutout_opaque: m.products_photo_cutout_error_opaque,
  cutout_failed: m.products_photo_cutout_error_failed,
  busy: m.products_photo_cutout_error_busy,
  too_large: m.products_photo_error_too_large,
  too_slow: m.products_photo_error_too_slow,
  signed_out: m.products_photo_error_signed_out,
  forbidden: m.products_photo_error_forbidden,
  network: m.products_photo_error_network,
  unavailable: m.products_photo_error_unavailable,
}

const uploadErrors: Record<PhotoUploadErrorKey, () => string> = {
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

const pickWidth = (originalWidth: number, target: number) => {
  const widths = photoWidths(originalWidth)
  return widths.find((w) => w >= target) ?? widths.at(-1) ?? originalWidth
}

export function ProductCutoutDrawer({
  photoId,
  width,
  height,
  alt,
  tileScale,
  hanging,
  onApply,
  onSessionEnded,
  onClose,
}: {
  photoId: string
  width: number
  height: number
  alt: string
  tileScale: number
  hanging: boolean
  onApply: (result: CutoutResult) => void
  onSessionEnded: () => void
  onClose: () => void
}) {
  const hydrated = useHydrated()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const requestIdRef = useRef(0)

  const [crop, setCrop] = useState<Box>(defaultCrop)
  const [result, setResult] = useState<CutoutResult | null>(null)
  const [errorText, setErrorText] = useState<string | null>(null)
  const [hasEnded, setHasEnded] = useState(false)
  const [isCutting, setIsCutting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  const isWorking = isCutting || isUploading
  const isLocked = !hydrated || isWorking

  const abortOnUnmount = useCallback(
    () => () => {
      abortRef.current?.abort()
    },
    []
  )

  const closeAndAbort = () => {
    abortRef.current?.abort()
    abortRef.current = null
    onClose()
  }

  const runCutout = async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const myRequestId = requestIdRef.current + 1
    requestIdRef.current = myRequestId
    setErrorText(null)
    setHasEnded(false)
    setIsCutting(true)
    try {
      const response = await fetch("/dashboard/api/photo-cutout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId, crop }),
        credentials: "same-origin",
        signal: controller.signal,
      })
      if (myRequestId !== requestIdRef.current || response.status === 499) {
        return
      }
      const payload: unknown = await response.json().catch(() => undefined)
      if (myRequestId !== requestIdRef.current) return
      if (!response.ok) {
        const key = cutoutErrorKey(response.status, readCode(payload))
        if (key === "signed_out") {
          setHasEnded(true)
          onSessionEnded()
          return
        }
        setErrorText(cutoutErrors[key]())
        return
      }
      if (!isCutoutResult(payload)) {
        setErrorText(m.products_photo_cutout_error_failed())
        return
      }
      setResult(payload)
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return
      if (myRequestId === requestIdRef.current) {
        setErrorText(m.products_photo_error_network())
      }
    } finally {
      if (myRequestId === requestIdRef.current) {
        abortRef.current = null
        setIsCutting(false)
      }
    }
  }

  const uploadCutout = async (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const myRequestId = requestIdRef.current + 1
    requestIdRef.current = myRequestId
    setErrorText(null)
    setHasEnded(false)
    setIsUploading(true)
    try {
      const response = await fetch("/dashboard/api/photos", {
        method: "POST",
        body: file,
        credentials: "same-origin",
        signal: controller.signal,
      })
      if (myRequestId !== requestIdRef.current || response.status === 499) {
        return
      }
      const payload: unknown = await response.json().catch(() => undefined)
      if (myRequestId !== requestIdRef.current) return
      if (!response.ok) {
        const key = photoUploadErrorKey(response.status, readCode(payload))
        if (key === "signed_out") {
          setHasEnded(true)
          onSessionEnded()
          return
        }
        setErrorText(uploadErrors[key]())
        return
      }
      if (!isUploadedResponse(payload)) {
        setErrorText(m.products_photo_error_unavailable())
        return
      }
      if (!payload.transparent || !payload.box) {
        setErrorText(m.products_photo_cutout_error_upload_opaque())
        return
      }
      setResult({
        id: payload.id,
        width: payload.width,
        height: payload.height,
        transparent: true,
        box: payload.box,
      })
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return
      if (myRequestId === requestIdRef.current) {
        setErrorText(m.products_photo_error_network())
      }
    } finally {
      if (myRequestId === requestIdRef.current) {
        abortRef.current = null
        setIsUploading(false)
      }
    }
  }

  const cropSrc = photoUrl(photoId, pickWidth(width, 1200))
  const previewSrc = result
    ? photoUrl(result.id, pickWidth(result.width, 800))
    : ""

  return (
    <WorkDrawer
      title={m.products_photo_cutout_title()}
      size="lg"
      isBusy={false}
      isDirty={result !== null && !isWorking}
      failure={null}
      onClose={closeAndAbort}
    >
      <WorkDrawerBody>
        <div ref={abortOnUnmount} className="flex flex-col gap-4">
          {hasEnded && <EndedNotice />}
          <p className="text-sm text-muted-foreground">
            {result
              ? m.products_photo_cutout_preview_hint()
              : m.products_photo_cutout_crop_hint()}
          </p>

          <Input
            ref={fileInputRef}
            type="file"
            aria-label={m.products_photo_cutout_upload_png()}
            accept="image/png,image/webp,image/avif"
            disabled={isLocked}
            className="hidden"
            onChange={(event) => {
              void uploadCutout(event.target.files)
              event.target.value = ""
            }}
          />

          {result ? (
            <div className="mx-auto w-full max-w-80">
              <ProductTileMedia align={hanging ? "top" : "bottom"}>
                <Cutout
                  src={previewSrc}
                  width={result.width}
                  height={result.height}
                  frame={result.box}
                  scale={tileScale}
                  alt={alt}
                />
              </ProductTileMedia>
            </div>
          ) : (
            <CropFrame
              src={cropSrc}
              width={width}
              height={height}
              alt={alt}
              value={crop}
              disabled={isLocked}
              labels={{
                frame: m.products_photo_cutout_frame(),
                nw: m.products_photo_cutout_handle_nw(),
                ne: m.products_photo_cutout_handle_ne(),
                sw: m.products_photo_cutout_handle_sw(),
                se: m.products_photo_cutout_handle_se(),
              }}
              onChange={(next) => {
                setErrorText(null)
                setCrop(next)
              }}
            />
          )}

          {errorText && (
            <Alert variant="destructive">
              <AlertDescription>{errorText}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={isLocked}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploading ? (
                <>
                  <Spinner />
                  {m.products_photo_cutout_uploading()}
                </>
              ) : (
                <>
                  <IconUpload aria-hidden="true" data-icon="inline-start" />
                  {m.products_photo_cutout_upload_png()}
                </>
              )}
            </Button>
          </div>
        </div>
      </WorkDrawerBody>

      <WorkDrawerFooter isBusy={false}>
        {result ? (
          <>
            <Button
              variant="secondary"
              disabled={isLocked}
              onClick={() => {
                setErrorText(null)
                setResult(null)
              }}
            >
              {m.products_photo_cutout_redo()}
            </Button>
            <Button
              disabled={isLocked}
              onClick={() => {
                onApply(result)
                closeAndAbort()
              }}
            >
              {m.products_photo_cutout_apply()}
            </Button>
          </>
        ) : (
          <Button disabled={isLocked} onClick={() => void runCutout()}>
            {isCutting ? (
              <>
                <Spinner />
                {m.products_photo_cutout_running()}
              </>
            ) : (
              <>
                <IconScissors aria-hidden="true" data-icon="inline-start" />
                {m.products_photo_cutout_action()}
              </>
            )}
          </Button>
        )}
      </WorkDrawerFooter>
    </WorkDrawer>
  )
}
