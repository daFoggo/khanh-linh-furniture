import { useQuery } from "@tanstack/react-query"
import { isSafeHref } from "@workspace/db/href"
import { maxPostCards } from "@workspace/db/post"
import type { PhotoMeta } from "@workspace/db/product"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Form } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemGroupItem,
  ItemTitle,
} from "@workspace/ui/components/item"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import { useId, useState } from "react"
import type { ReactNode } from "react"

import { FormError } from "@/components/form-error"
import {
  WorkDrawer,
  WorkDrawerBody,
  WorkDrawerFooter,
} from "@/components/work-drawer"
import { findProducts } from "@/lib/find-products"
import type { UploadedPhoto } from "@/lib/upload-photo"
import { m } from "@/paraglide/messages"
import { readBlock } from "../content"
import { postProductsQuery } from "../queries"
import { PhotoPicker } from "./photo-picker"
import type { PhotoAttrs } from "./post-blocks"

function InsertDrawer({
  title,
  action,
  isBusy = false,
  isDirty,
  onSubmit,
  onClose,
  children,
}: {
  title: string
  action: ReactNode
  isBusy?: boolean
  isDirty: boolean
  onSubmit: () => void
  onClose: () => void
  children: ReactNode
}) {
  return (
    <WorkDrawer
      title={title}
      isBusy={isBusy}
      isDirty={isDirty}
      failure={undefined}
      onClose={onClose}
    >
      <Form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onSubmit()
        }}
      >
        <WorkDrawerBody>
          <FieldGroup>{children}</FieldGroup>
        </WorkDrawerBody>
        <WorkDrawerFooter isBusy={isBusy}>{action}</WorkDrawerFooter>
      </Form>
    </WorkDrawer>
  )
}

export function LinkDrawer({
  href,
  onSave,
  onRemove,
  onClose,
}: {
  href: string
  onSave: (href: string) => void
  onRemove: () => void
  onClose: () => void
}) {
  const id = useId()
  const [address, setAddress] = useState(href)
  const [isInvalid, setIsInvalid] = useState(false)

  return (
    <InsertDrawer
      title={m.posts_link()}
      isDirty={address !== href}
      action={
        <>
          {href && (
            <Button variant="secondary" onClick={onRemove}>
              {m.posts_link_remove()}
            </Button>
          )}
          <Button type="submit">{m.posts_link_save()}</Button>
        </>
      }
      onSubmit={() => {
        const typed = address.trim()
        if (isSafeHref(typed)) onSave(typed)
        else setIsInvalid(true)
      }}
      onClose={onClose}
    >
      <Field data-invalid={isInvalid || undefined}>
        <FieldLabel htmlFor={id}>{m.posts_link_address()}</FieldLabel>
        <Input
          id={id}
          value={address}
          inputMode="url"
          autoComplete="off"
          placeholder={m.posts_link_example()}
          aria-invalid={isInvalid || undefined}
          aria-describedby={`${id}-text`}
          onChange={(event) => {
            setIsInvalid(false)
            setAddress(event.target.value)
          }}
        />
        {isInvalid ? (
          <FieldError id={`${id}-text`}>{m.posts_link_invalid()}</FieldError>
        ) : (
          <FieldDescription id={`${id}-text`}>
            {m.posts_link_hint()}
          </FieldDescription>
        )}
      </Field>
    </InsertDrawer>
  )
}

export function PhotoDrawer({
  photo,
  photoMeta,
  onUploaded,
  onSave,
  onClose,
}: {
  photo: PhotoAttrs | undefined
  photoMeta: Record<string, PhotoMeta>
  onUploaded: (photo: UploadedPhoto) => void
  onSave: (photo: PhotoAttrs) => void
  onClose: () => void
}) {
  const id = useId()
  const [photoId, setPhotoId] = useState(photo?.photoId)
  const [alt, setAlt] = useState(photo?.alt ?? "")
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<"photo" | "alt">()

  return (
    <InsertDrawer
      title={photo ? m.posts_photo_edit() : m.posts_photo()}
      isBusy={isUploading}
      isDirty={photoId !== photo?.photoId || alt !== (photo?.alt ?? "")}
      action={
        <Button type="submit" disabled={isUploading}>
          {photo ? m.posts_photo_save() : m.posts_photo()}
        </Button>
      }
      onSubmit={() => {
        const block = readBlock("photo", { photoId, alt })
        if (block?.type === "photo") onSave(block.attrs)
        else setError(photoId ? "alt" : "photo")
      }}
      onClose={onClose}
    >
      <Field data-invalid={error === "photo" || undefined}>
        <PhotoPicker
          photoId={photoId}
          meta={photoId ? photoMeta[photoId] : undefined}
          alt={alt}
          isBusy={false}
          onBusy={setIsUploading}
          onPhoto={(uploaded) => {
            setError(undefined)
            setPhotoId(uploaded.id)
            onUploaded(uploaded)
          }}
        />
        {error === "photo" && (
          <FieldError>{m.posts_photo_required()}</FieldError>
        )}
      </Field>
      <Field data-invalid={error === "alt" || undefined}>
        <FieldLabel htmlFor={id}>{m.posts_photo_alt()}</FieldLabel>
        <Input
          id={id}
          value={alt}
          maxLength={200}
          autoComplete="off"
          placeholder={m.posts_cover_alt_example()}
          aria-invalid={error === "alt" || undefined}
          aria-describedby={`${id}-text`}
          onChange={(event) => {
            setError(undefined)
            setAlt(event.target.value)
          }}
        />
        {error === "alt" ? (
          <FieldError id={`${id}-text`}>{m.form_required()}</FieldError>
        ) : (
          <FieldDescription id={`${id}-text`}>
            {m.posts_photo_alt_hint()}
          </FieldDescription>
        )}
      </Field>
    </InsertDrawer>
  )
}

export function ProductDrawer({
  cards,
  onInsert,
  onClose,
}: {
  cards: number
  onInsert: (productId: number) => void
  onClose: () => void
}) {
  const id = useId()
  const [search, setSearch] = useState("")
  const products = useQuery(postProductsQuery)
  const found = findProducts(products.data ?? [], search)

  return (
    <WorkDrawer
      title={m.posts_product()}
      isBusy={false}
      failure={undefined}
      onClose={onClose}
    >
      <WorkDrawerBody>
        <Field>
          <FieldLabel htmlFor={id}>{m.promotions_product_search()}</FieldLabel>
          <Input
            id={id}
            value={search}
            autoComplete="off"
            placeholder={m.posts_product_search_example()}
            onChange={(event) => {
              setSearch(event.target.value)
            }}
          />
        </Field>
        {products.isPending && <SkeletonText label={m.loading()} />}
        {products.isError && (
          <FormError
            error={products.error}
            fallback={m.posts_products_failed()}
            unanswered={m.posts_products_failed()}
          />
        )}
        {products.isSuccess && found.length === 0 && (
          <FieldDescription>{m.promotions_products_empty()}</FieldDescription>
        )}
        <ItemGroup>
          {found.map((item) => (
            <ItemGroupItem key={item.id}>
              <ItemContent>
                <ItemTitle>
                  {item.name}
                  {(item.isHidden || !item.isPublished) && (
                    <Badge variant="secondary">
                      {item.isHidden
                        ? m.promotions_product_hidden()
                        : m.promotions_product_draft()}
                    </Badge>
                  )}
                </ItemTitle>
                <ItemDescription>
                  {[item.code, item.categoryName].join(" · ")}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={cards >= maxPostCards}
                  aria-label={m.posts_product_add_of({ name: item.name })}
                  onClick={() => {
                    onInsert(item.id)
                  }}
                >
                  {m.posts_product_add()}
                </Button>
              </ItemActions>
            </ItemGroupItem>
          ))}
        </ItemGroup>
      </WorkDrawerBody>
      <WorkDrawerFooter isBusy={false} closeLabel={m.dialog_close()} />
    </WorkDrawer>
  )
}
