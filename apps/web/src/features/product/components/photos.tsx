import { useHydrated } from "@tanstack/react-router"
import type { ShopPhoto, ShopProduct } from "@workspace/db/shop"
import { Badge } from "@workspace/ui/components/badge"
import { PhotoCaption, PhotoFigure } from "@workspace/ui/components/photo"
import {
  ProductGallery,
  ProductGalleryCaption,
  ProductGallerySlide,
  ProductGalleryStage,
  ProductGalleryThumb,
  ProductGalleryThumbs,
} from "@workspace/ui/components/product-gallery"
import { Shape } from "@workspace/ui/components/shape"
import { usePhotoReady } from "@workspace/ui/hooks/use-photo-ready"

import type { ReactNode } from "react"

import { ProductPhoto } from "@/components/product-photo"
import { photoSource } from "@/lib/photo"
import { toneOf } from "@/lib/tone"
import { m } from "@/paraglide/messages"
import { captionOf, isInFirstColour, isSample, splitPhotos } from "../view"

const onStage = "(width < 64rem) 100vw, 56vw"
const inThumb = "64px"
const saidByItsButton = ""

export function useShownColour(
  colour: number | undefined,
  first: ShopPhoto | undefined,
  sizes = onStage
) {
  return usePhotoReady(colour, first ? photoSource(first, sizes) : {})
}

export function Stage({
  product,
  photos,
  colour,
  percent,
  isShort = false,
  sizes = onStage,
}: {
  product: Pick<ShopProduct, "name" | "category" | "hanging" | "colours">
  photos: ShopPhoto[]
  colour: number | undefined
  percent: number | undefined
  isShort?: boolean
  sizes?: string
}) {
  const isHydrated = useHydrated()
  const firstColour = product.colours[0]?.name.toLowerCase()
  return (
    <ProductGallery
      tone={toneOf(product.category.tint)}
      photosKey={String(colour)}
      className={
        isShort
          ? "h-[min(38svh,20rem)] md:h-full md:min-h-96"
          : "h-[min(100vw,52svh)] lg:h-full"
      }
    >
      <ProductGalleryStage>
        {photos.map((photo, index) => (
          <ProductGallerySlide
            key={index === 0 ? "main" : photo.id}
            align={product.hanging && index === 0 ? "top" : "center"}
          >
            <ProductPhoto
              photo={photo}
              sizes={sizes}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : undefined}
            />
            {isInFirstColour(product, photo, colour) && firstColour && (
              <ProductGalleryCaption>
                {m.product_photo_colour({ colour: firstColour })}
              </ProductGalleryCaption>
            )}
          </ProductGallerySlide>
        ))}
      </ProductGalleryStage>
      {percent !== undefined && (
        <Badge variant="sale">{m.product_percent({ percent })}</Badge>
      )}
      {photos.length > 1 && (
        <ProductGalleryThumbs
          aria-label={m.product_views({ name: product.name })}
        >
          {photos.map((photo, index) => (
            <ProductGalleryThumb
              key={index === 0 ? "main" : photo.id}
              index={index}
              disabled={!isHydrated}
              aria-label={m.product_view({ number: index + 1, alt: photo.alt })}
            >
              <ProductPhoto
                photo={{ ...photo, alt: saidByItsButton }}
                sizes={inThumb}
              />
            </ProductGalleryThumb>
          ))}
        </ProductGalleryThumbs>
      )}
    </ProductGallery>
  )
}

function Scene({
  product,
  photo,
  colour,
  sizes,
  className,
  isLarge = false,
}: {
  product: ShopProduct
  photo: ShopPhoto
  colour: number | undefined
  sizes: string
  className: string
  isLarge?: boolean
}) {
  const firstColour = product.colours[0]?.name.toLowerCase()
  const name = captionOf(product, photo)
  const picture = <ProductPhoto photo={photo} sizes={sizes} />
  return (
    <PhotoFigure surface={isLarge ? "photo" : "tile"} className={className}>
      {!isLarge && isSample(name) ? (
        <Shape
          variant="clip"
          shape="cookie9"
          className="mb-8 aspect-square h-3/5 w-auto"
        >
          {picture}
        </Shape>
      ) : (
        picture
      )}
      <PhotoCaption>
        {isInFirstColour(product, photo, colour) && firstColour
          ? m.product_photo_of_colour({ name, colour: firstColour })
          : name}
      </PhotoCaption>
    </PhotoFigure>
  )
}

export function Scenes({
  product,
  colour,
  children,
}: {
  product: ShopProduct
  colour: number | undefined
  children: ReactNode
}) {
  const [large, ...small] = splitPhotos(product, colour).scenes
  if (!large) return children
  return (
    <div className="grid gap-gap lg:grid-cols-[7fr_5fr]">
      <Scene
        product={product}
        photo={large}
        colour={colour}
        sizes="(width < 64rem) 100vw, 58vw"
        className="aspect-square sm:aspect-4/3 lg:aspect-auto lg:min-h-120 lg:contain-size"
        isLarge
      />
      <div className="flex min-w-0 flex-col gap-gap">
        {children}
        {small.length > 0 && (
          <div className="grid grid-cols-2 gap-gap">
            {small.map((photo) => (
              <Scene
                key={photo.id}
                product={product}
                photo={photo}
                colour={colour}
                sizes="(width < 64rem) 50vw, 22vw"
                className="grid aspect-square grid-rows-1 place-items-center first:nth-last-[odd]:col-span-2 first:nth-last-[odd]:aspect-2/1"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
