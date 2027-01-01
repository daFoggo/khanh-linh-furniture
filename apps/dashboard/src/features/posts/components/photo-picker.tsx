import { IconUpload } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { photoUrl } from "@workspace/db/photo-sizes"
import type { PhotoMeta } from "@workspace/db/product"
import { Button } from "@workspace/ui/components/button"
import { FailureAlert } from "@workspace/ui/components/failure-alert"
import { Input } from "@workspace/ui/components/input"
import { Photo } from "@workspace/ui/components/photo"
import { Spinner } from "@workspace/ui/components/spinner"
import { useRef, useState } from "react"
import type { ReactNode } from "react"

import { EndedNotice } from "@/components/work-drawer"
import type { PhotoUploadErrorKey } from "@/lib/slug"
import { uploadErrorMessages, uploadPhoto } from "@/lib/upload-photo"
import type { UploadedPhoto } from "@/lib/upload-photo"
import { m } from "@/paraglide/messages"

const unknownSize: PhotoMeta = { width: 1600, height: 1000, transparent: false }

export function PhotoPicker({
  id,
  photoId,
  meta = unknownSize,
  alt,
  focusX,
  focusY,
  isBusy,
  onBusy,
  onPhoto,
  children,
}: {
  id?: string
  photoId: string | undefined
  meta?: PhotoMeta | undefined
  alt: string
  focusX?: number
  focusY?: number
  isBusy: boolean
  onBusy: (isUploading: boolean) => void
  onPhoto: (photo: UploadedPhoto) => void
  children?: ReactNode
}) {
  const hydrated = useHydrated()
  const fileRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<PhotoUploadErrorKey>()
  const isLocked = !hydrated || isBusy || isUploading

  const upload = async (file: File) => {
    setError(undefined)
    setIsUploading(true)
    onBusy(true)
    const result = await uploadPhoto(file)
    setIsUploading(false)
    onBusy(false)
    if (fileRef.current) fileRef.current.value = ""
    if ("error" in result) setError(result.error)
    else onPhoto(result.photo)
  }

  return (
    <div className="flex flex-col items-start gap-3">
      {photoId && (
        <div className="aspect-[16/10] w-full max-w-md overflow-hidden rounded-tile bg-photo">
          <Photo
            src={photoUrl(photoId, Math.min(800, meta.width))}
            alt={alt}
            width={meta.width}
            height={meta.height}
            focusX={focusX}
            focusY={focusY}
          />
        </div>
      )}
      <Input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        aria-label={m.posts_photo_upload()}
        disabled={isLocked}
        onChange={(event) => {
          const [file] = event.target.files ?? []
          if (file) void upload(file)
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          id={id}
          variant="secondary"
          disabled={isLocked}
          focusableWhenDisabled
          onClick={() => {
            fileRef.current?.click()
          }}
        >
          {isUploading && <Spinner />}
          <IconUpload aria-hidden="true" data-icon="inline-start" />
          {isUploading && m.posts_photo_uploading()}
          {!isUploading &&
            (photoId ? m.posts_photo_change() : m.posts_photo_upload())}
        </Button>
        {children}
      </div>
      {error === "signed_out" && <EndedNotice />}
      {error && error !== "signed_out" && (
        <FailureAlert>{uploadErrorMessages[error]()}</FailureAlert>
      )}
    </div>
  )
}
